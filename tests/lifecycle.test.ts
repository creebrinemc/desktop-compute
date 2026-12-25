import { describe, expect, test } from "bun:test";
import type { ModelProfile } from "../src/models/profiles";
import type { ModelRuntime } from "../src/models/runtime";
import {
  ModelLifecycleError,
  ModelLifecycleManager,
} from "../src/models/lifecycle";

const profile: ModelProfile = {
  id: "general",
  name: "General Assistant",
  providerId: "ollama",
  modelId: "example-model",
  contextWindow: 8192,
  maxOutputTokens: 2048,
  capabilities: ["chat"],
  temperature: 0.7,
};

function createRuntime(): ModelRuntime {
  return {
    load: async () => {},
    unloadProfile: async () => {},
  };
}

describe("Model Lifecycle Manager", () => {
  test("starts unloaded", () => {
    const manager = new ModelLifecycleManager(createRuntime());

    expect(manager.getStatus().state).toBe("unloaded");
  });

  test("loads a model", async () => {
    const manager = new ModelLifecycleManager(createRuntime());

    await manager.load(profile);

    expect(manager.getStatus()).toEqual({
      state: "ready",
      profileId: "general",
      error: null,
    });
  });

  test("does not load the same model twice", async () => {
    let loadCount = 0;

    const manager = new ModelLifecycleManager({
      load: async () => {
        loadCount++;
      },
      unloadProfile: async () => {},
    });

    await manager.load(profile);
    await manager.load(profile);

    expect(loadCount).toBe(1);
  });

  test("rejects loading a different model while one is ready", async () => {
    const manager = new ModelLifecycleManager(createRuntime());

    await manager.load(profile);

    await expect(
      manager.load({ ...profile, id: "coding" }),
    ).rejects.toThrow(ModelLifecycleError);
  });

  test("unloads a model", async () => {
    const manager = new ModelLifecycleManager(createRuntime());

    await manager.load(profile);
    await manager.unload();

    expect(manager.getStatus().state).toBe("unloaded");
  });

  test("does nothing when already unloaded", async () => {
    const manager = new ModelLifecycleManager(createRuntime());

    await manager.unload();

    expect(manager.getStatus().state).toBe("unloaded");
  });

  test("records load failures", async () => {
    const manager = new ModelLifecycleManager({
      load: async () => {
        throw new Error("Runtime unavailable");
      },
      unloadProfile: async () => {},
    });

    await expect(manager.load(profile)).rejects.toThrow(
      "Runtime unavailable",
    );

    expect(manager.getStatus()).toEqual({
      state: "error",
      profileId: "general",
      error: "Runtime unavailable",
    });
  });

  test("records unload failures", async () => {
    const manager = new ModelLifecycleManager({
      load: async () => {},
      unloadProfile: async () => {
        throw new Error("Unload failed");
      },
    });

    await manager.load(profile);

    await expect(manager.unload()).rejects.toThrow("Unload failed");

    expect(manager.getStatus().state).toBe("error");
    expect(manager.getStatus().profileId).toBe("general");
  });

  test("rejects concurrent load operations", async () => {
    let finishLoad!: () => void;

    const manager = new ModelLifecycleManager({
      load: () =>
        new Promise<void>((resolve) => {
          finishLoad = resolve;
        }),
      unloadProfile: async () => {},
    });

    const loading = manager.load(profile);

    await expect(
      manager.load({ ...profile, id: "coding" }),
    ).rejects.toThrow(ModelLifecycleError);

    finishLoad();
    await loading;

    expect(manager.getStatus().state).toBe("ready");
  });
});
