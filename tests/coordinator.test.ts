import { describe, expect, test } from "bun:test";
import type { ExecutionProvider } from "../src/providers/interface";
import { ProviderRegistry } from "../src/providers/registry";
import type { ModelProfile } from "../src/models/profiles";
import { ModelRegistry } from "../src/models/registry";
import { ModelResolver } from "../src/models/resolver";
import type { ModelRuntime } from "../src/models/runtime";
import { ModelLifecycleManager } from "../src/models/lifecycle";
import { ModelCoordinator } from "../src/models/coordinator";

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

function setup(isBusy = () => false) {
  const models = new ModelRegistry();
  const providers = new ProviderRegistry();

  const provider: ExecutionProvider = {
    id: "test",
    execute: async () => {},
  };

  models.register(general);
  models.register(coding);
  providers.register(provider);

  const events: string[] = [];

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
  const coordinator = new ModelCoordinator(
    resolver,
    lifecycle,
    isBusy,
  );

  return { coordinator, lifecycle, events };
}

describe("Model Coordinator", () => {
  test("loads the requested model", async () => {
    const { coordinator, lifecycle, events } = setup();

    await coordinator.prepare("general");

    expect(lifecycle.getStatus().profileId).toBe("general");
    expect(events).toEqual(["load:general"]);
  });

  test("does not reload an already active model", async () => {
    const { coordinator, events } = setup();

    await coordinator.prepare("general");
    await coordinator.prepare("general");

    expect(events).toEqual(["load:general"]);
  });

  test("unloads the old model before loading another", async () => {
    const { coordinator, lifecycle, events } = setup();

    await coordinator.prepare("general");
    await coordinator.prepare("coding");

    expect(events).toEqual([
      "load:general",
      "unload:general",
      "load:coding",
    ]);
    expect(lifecycle.getStatus().profileId).toBe("coding");
  });

  test("rejects model switching during active inference", async () => {
    const { coordinator } = setup(() => true);

    await expect(
      coordinator.prepare("general"),
    ).rejects.toThrow("Cannot switch models while inference is active");
  });

  test("allows reuse of the active model during inference", async () => {
    const models = new ModelRegistry();
    const providers = new ProviderRegistry();

    models.register(general);
    providers.register({
      id: "test",
      execute: async () => {},
    });

    let loadCount = 0;

    const lifecycle = new ModelLifecycleManager({
      load: async () => {
        loadCount++;
      },
      unloadProfile: async () => {},
    });

    await lifecycle.load(general);

    const coordinator = new ModelCoordinator(
      new ModelResolver(models, providers),
      lifecycle,
      () => true,
    );

    await coordinator.prepare("general");

    expect(lifecycle.getStatus().state).toBe("ready");
    expect(loadCount).toBe(1);
  });
});
