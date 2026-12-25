import { describe, expect, test } from "bun:test";
import type { ExecutionProvider } from "../src/providers/interface";
import { ProviderRegistry } from "../src/providers/registry";
import type { ModelProfile } from "../src/models/profiles";
import {
  ModelProfileNotFoundError,
  ModelRegistry,
} from "../src/models/registry";
import { ModelResolver } from "../src/models/resolver";
import { ProviderNotFoundError } from "../src/providers/registry";

const profile: ModelProfile = {
  id: "coding",
  name: "Coding Assistant",
  providerId: "ollama",
  modelId: "example-coder",
  contextWindow: 8192,
  maxOutputTokens: 4096,
  capabilities: ["chat", "coding"],
  temperature: 0.3,
};

const provider: ExecutionProvider = {
  id: "ollama",
  execute: async () => {},
};

describe("Model Resolver", () => {
  test("resolves a profile and its provider", () => {
    const models = new ModelRegistry();
    const providers = new ProviderRegistry();

    models.register(profile);
    providers.register(provider);

    const resolver = new ModelResolver(models, providers);
    const resolved = resolver.resolve("coding");

    expect(resolved.profile).toEqual(profile);
    expect(resolved.provider).toBe(provider);
  });

  test("rejects an unknown profile", () => {
    const resolver = new ModelResolver(
      new ModelRegistry(),
      new ProviderRegistry(),
    );

    expect(() => resolver.resolve("unknown")).toThrow(
      ModelProfileNotFoundError,
    );
  });

  test("rejects a profile with an unavailable provider", () => {
    const models = new ModelRegistry();
    models.register(profile);

    const resolver = new ModelResolver(
      models,
      new ProviderRegistry(),
    );

    expect(() => resolver.resolve("coding")).toThrow(
      ProviderNotFoundError,
    );
  });

  test("resolves different profiles independently", () => {
    const models = new ModelRegistry();
    const providers = new ProviderRegistry();

    const secondProfile: ModelProfile = {
      ...profile,
      id: "general",
      providerId: "local-runtime",
    };

    const secondProvider: ExecutionProvider = {
      id: "local-runtime",
      execute: async () => {},
    };

    models.register(profile);
    models.register(secondProfile);
    providers.register(provider);
    providers.register(secondProvider);

    const resolver = new ModelResolver(models, providers);

    expect(resolver.resolve("coding").provider.id).toBe("ollama");
    expect(resolver.resolve("general").provider.id).toBe("local-runtime");
  });
});
