import { describe, expect, test } from "bun:test";
import type { ExecutionProvider } from "../src/providers/interface";
import { checkProviderHealth } from "../src/providers/health";
import { ProviderMonitor } from "../src/providers/monitor";
import { ProviderRegistry } from "../src/providers/registry";

describe("Provider Health", () => {
  test("reports a healthy provider", async () => {
    const provider: ExecutionProvider = {
      id: "healthy",
      execute: async () => {},
      healthCheck: async () => {},
    };

    const result = await checkProviderHealth(provider);

    expect(result.providerId).toBe("healthy");
    expect(result.status).toBe("healthy");
    expect(result.error).toBeNull();
  });

  test("reports an unavailable provider", async () => {
    const provider: ExecutionProvider = {
      id: "offline",
      execute: async () => {},
      healthCheck: async () => {
        throw new Error("Connection refused");
      },
    };

    const result = await checkProviderHealth(provider);

    expect(result.status).toBe("unavailable");
    expect(result.error).toBe("Connection refused");
  });

  test("reports unsupported when health checks are absent", async () => {
    const provider: ExecutionProvider = {
      id: "basic",
      execute: async () => {},
    };

    const result = await checkProviderHealth(provider);

    expect(result.status).toBe("unsupported");
  });

  test("checks all registered providers", async () => {
    const registry = new ProviderRegistry();

    registry.register({
      id: "online",
      execute: async () => {},
      healthCheck: async () => {},
    });

    registry.register({
      id: "offline",
      execute: async () => {},
      healthCheck: async () => {
        throw new Error("Offline");
      },
    });

    const monitor = new ProviderMonitor(registry);
    const results = await monitor.checkAll();

    expect(results).toHaveLength(2);
    expect(results.map((result) => result.status)).toEqual([
      "healthy",
      "unavailable",
    ]);
  });

  test("checks an individual provider", async () => {
    const registry = new ProviderRegistry();

    registry.register({
      id: "ollama",
      execute: async () => {},
      healthCheck: async () => {},
    });

    const monitor = new ProviderMonitor(registry);
    const result = await monitor.check("ollama");

    expect(result.status).toBe("healthy");
  });
});
