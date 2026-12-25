import { describe, expect, test } from "bun:test";
import type { AgentRequest } from "../src/requests/types";
import type { ExecutionProvider } from "../src/providers/interface";
import { ProviderRegistry } from "../src/providers/registry";
import type { ModelProfile } from "../src/models/profiles";
import { ModelRegistry } from "../src/models/registry";
import { ModelResolver } from "../src/models/resolver";
import type { ModelRuntime } from "../src/models/runtime";
import { ModelLifecycleManager } from "../src/models/lifecycle";
import { ModelExecutionService } from "../src/scheduler/model-executor";

const general: ModelProfile = {
  id: "general",
  name: "General",
  providerId: "test",
  modelId: "general-model",
  contextWindow: 8192,
  maxOutputTokens: 2048,
  capabilities: ["chat"],
  temperature: 0.7,
};

const coding: ModelProfile = {
  ...general,
  id: "coding",
  name: "Coding",
  modelId: "coding-model",
  capabilities: ["chat", "coding"],
};

function createRequest(profileId: string): AgentRequest {
  return {
    id: crypto.randomUUID(),
    agentId: "test-agent",
    conversationId: null,
    modelProfile: profileId,
    priority: "normal",
    status: "running",
    payload: JSON.stringify({ message: "Test" }),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function setup(
  execute: ExecutionProvider["execute"] = async () => ({ text: "Test response" }),
  healthCheck?: ExecutionProvider["healthCheck"],
) {
  const models = new ModelRegistry();
  const providers = new ProviderRegistry();
  const events: string[] = [];

  models.register(general);
  models.register(coding);

  const provider: ExecutionProvider = {
    id: "test",
    execute: async (request, context) => {
      events.push(`execute:${request.modelProfile}`);
      return await execute(request, context);
    },
    healthCheck,
  };

  providers.register(provider);

  const runtime: ModelRuntime = {
    load: async (profile) => {
      events.push(`load:${profile.id}`);
    },
    unloadProfile: async (id) => {
      events.push(`unload:${id}`);
    },
  };

  const lifecycle = new ModelLifecycleManager(runtime);
  const resolver = new ModelResolver(models, providers);
  const service = new ModelExecutionService(resolver, lifecycle);

  return { service, lifecycle, events };
}

describe("Model Execution Service", () => {
  test("prepares a model before executing a request", async () => {
    const { service, lifecycle, events } = setup();

    await service.execute(createRequest("general"), {
      signal: new AbortController().signal,
    });

    expect(events).toEqual([
      "load:general",
      "execute:general",
    ]);
    expect(lifecycle.getStatus().state).toBe("ready");
    expect(service.isInferenceBusy).toBe(false);
  });

  test("switches models between sequential requests", async () => {
    const { service, events } = setup();
    const context = { signal: new AbortController().signal };

    await service.execute(createRequest("general"), context);
    await service.execute(createRequest("coding"), context);

    expect(events).toEqual([
      "load:general",
      "execute:general",
      "unload:general",
      "load:coding",
      "execute:coding",
    ]);
  });

  test("does not execute when the provider is unavailable", async () => {
    const { service, events } = setup(
      async () => {
        throw new Error("Should not execute");
      },
      async () => {
        throw new Error("Connection refused");
      },
    );

    await expect(
      service.execute(createRequest("general"), {
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow("Connection refused");

    expect(events).toEqual([]);
  });
});
