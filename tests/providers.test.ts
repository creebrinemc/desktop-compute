import { describe, expect, test } from "bun:test";
import type { ExecutionProvider } from "../src/providers/interface";
import {
  DuplicateProviderError,
  ProviderNotFoundError,
  ProviderRegistry,
} from "../src/providers/registry";

function createProvider(id: string): ExecutionProvider {
  return {
    id,
    execute: async () => {},
  };
}

describe("Provider Registry", () => {
  test("registers and retrieves a provider", () => {
    const registry = new ProviderRegistry();
    const provider = createProvider("ollama");

    registry.register(provider);

    expect(registry.get("ollama")).toBe(provider);
  });

  test("rejects duplicate provider IDs", () => {
    const registry = new ProviderRegistry();

    registry.register(createProvider("ollama"));

    expect(() => registry.register(createProvider("ollama"))).toThrow(
      DuplicateProviderError,
    );
  });

  test("throws when a provider does not exist", () => {
    const registry = new ProviderRegistry();

    expect(() => registry.get("unknown")).toThrow(ProviderNotFoundError);
  });

  test("lists registered providers", () => {
    const registry = new ProviderRegistry();

    registry.register(createProvider("ollama"));
    registry.register(createProvider("llamacpp"));

    expect(registry.list()).toEqual(["ollama", "llamacpp"]);
  });

  test("unregisters a provider", () => {
    const registry = new ProviderRegistry();

    registry.register(createProvider("ollama"));

    expect(registry.unregister("ollama")).toBe(true);
    expect(registry.has("ollama")).toBe(false);
    expect(registry.unregister("ollama")).toBe(false);
  });
});
