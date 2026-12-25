import { describe, expect, test } from "bun:test";
import {
  ModelProfileSchema,
  type ModelProfile,
} from "../src/models/profiles";
import {
  DuplicateModelProfileError,
  ModelProfileNotFoundError,
  ModelRegistry,
} from "../src/models/registry";

const profile: ModelProfile = {
  id: "general",
  name: "General Assistant",
  providerId: "ollama",
  modelId: "example-model",
  contextWindow: 8192,
  maxOutputTokens: 2048,
  capabilities: ["chat", "reasoning"],
  temperature: 0.7,
};

describe("Model Profiles", () => {
  test("validates a valid profile", () => {
    expect(ModelProfileSchema.parse(profile)).toEqual(profile);
  });

  test("rejects an invalid context window", () => {
    expect(() =>
      ModelProfileSchema.parse({ ...profile, contextWindow: -1 }),
    ).toThrow();
  });

  test("rejects an invalid temperature", () => {
    expect(() =>
      ModelProfileSchema.parse({ ...profile, temperature: 3 }),
    ).toThrow();
  });

  test("applies the default temperature", () => {
    const { temperature, ...withoutTemperature } = profile;

    expect(
      ModelProfileSchema.parse(withoutTemperature).temperature,
    ).toBe(0.7);
  });

  test("registers and retrieves profiles", () => {
    const registry = new ModelRegistry();

    registry.register(profile);

    expect(registry.get("general")).toEqual(profile);
  });

  test("rejects duplicate profile IDs", () => {
    const registry = new ModelRegistry();

    registry.register(profile);

    expect(() => registry.register(profile)).toThrow(
      DuplicateModelProfileError,
    );
  });

  test("throws for unknown profiles", () => {
    const registry = new ModelRegistry();

    expect(() => registry.get("unknown")).toThrow(
      ModelProfileNotFoundError,
    );
  });

  test("lists and unregisters profiles", () => {
    const registry = new ModelRegistry();

    registry.register(profile);

    expect(registry.list()).toHaveLength(1);
    expect(registry.unregister("general")).toBe(true);
    expect(registry.has("general")).toBe(false);
  });
});
