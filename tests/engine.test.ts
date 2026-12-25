import { beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/database/client";
import { agentRequests } from "../src/database/schema";
import { createRequest, getRequest } from "../src/requests/manager";
import type { ExecutionProvider } from "../src/providers/interface";
import { Dispatcher } from "../src/scheduler/dispatcher";
import { SchedulerEngine } from "../src/scheduler/engine";

beforeEach(() => {
  db.delete(agentRequests).run();
});

function createRequestForEngine() {
  return createRequest({
    agentId: "jarvis",
    modelProfile: "general",
    priority: "normal",
    payload: { message: "Engine test" },
  });
}

async function waitForStatus(
  id: string,
  expected: string,
  timeoutMs = 2_000,
) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (getRequest(id)?.status === expected) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }

  throw new Error(`Request did not reach status '${expected}'`);
}

describe("Scheduler Engine", () => {
  test("automatically executes queued requests", async () => {
    const request = createRequestForEngine();
    const dispatcher = new Dispatcher();

    const provider: ExecutionProvider = {
      id: "test-provider",
      execute: async () => {},
    };

    const engine = new SchedulerEngine(dispatcher, provider, {
      pollIntervalMs: 10,
    });

    engine.start();

    try {
      await waitForStatus(request.id, "completed");
      expect(getRequest(request.id)?.status).toBe("completed");
    } finally {
      await engine.stop();
    }
  });

  test("continues processing after a provider failure", async () => {
    const failedRequest = createRequestForEngine();
    const successfulRequest = createRequestForEngine();

    const dispatcher = new Dispatcher();
    let executions = 0;

    const provider: ExecutionProvider = {
      id: "test-provider",
      execute: async () => {
        executions++;

        if (executions === 1) {
          throw new Error("Simulated provider failure");
        }
      },
    };

    const engine = new SchedulerEngine(dispatcher, provider, {
      pollIntervalMs: 10,
      onError: () => {},
    });

    engine.start();

    try {
      await waitForStatus(failedRequest.id, "failed");
      await waitForStatus(successfulRequest.id, "completed");

      expect(getRequest(failedRequest.id)?.status).toBe("failed");
      expect(getRequest(successfulRequest.id)?.status).toBe("completed");
    } finally {
      await engine.stop();
    }
  });

  test("supports graceful stopping", async () => {
    const request = createRequestForEngine();
    const dispatcher = new Dispatcher();

    const provider: ExecutionProvider = {
      id: "test-provider",
      execute: async () => {},
    };

    const engine = new SchedulerEngine(dispatcher, provider, {
      pollIntervalMs: 10,
    });

    engine.start();
    await waitForStatus(request.id, "completed");
    await engine.stop();

    expect(engine.isRunning).toBe(false);
  });

  test("aborts timed-out provider executions", async () => {
    const request = createRequestForEngine();
    const dispatcher = new Dispatcher();

    const provider: ExecutionProvider = {
      id: "test-provider",
      execute: async (_request, { signal }) => {
        await new Promise<void>((resolve, reject) => {
          if (signal.aborted) {
            reject(signal.reason);
            return;
          }

          signal.addEventListener(
            "abort",
            () => reject(signal.reason),
            { once: true },
          );
        });
      },
    };

    const engine = new SchedulerEngine(dispatcher, provider, {
      requestTimeoutMs: 30,
      pollIntervalMs: 10,
    });

    engine.start();

    try {
      await waitForStatus(request.id, "failed");
      expect(getRequest(request.id)?.status).toBe("failed");
    } finally {
      await engine.stop();
    }
  });
});
