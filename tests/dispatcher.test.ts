import { beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/database/client";
import { agentRequests } from "../src/database/schema";
import { createRequest, getRequest } from "../src/requests/manager";
import { Dispatcher } from "../src/scheduler/dispatcher";

beforeEach(() => {
  db.delete(agentRequests).run();
});

function createQueuedRequest(priority: "critical" | "normal" = "normal") {
  return createRequest({
    agentId: "jarvis",
    modelProfile: "general",
    priority,
    payload: { message: "Test request" },
  });
}

describe("Dispatcher", () => {
  test("executes the highest-priority request", async () => {
    const normal = createQueuedRequest("normal");
    const critical = createQueuedRequest("critical");
    const dispatcher = new Dispatcher();

    let executedId = "";

    await dispatcher.runNext(async (request) => {
      executedId = request.id;
    });

    expect(executedId).toBe(critical.id);
    expect(getRequest(critical.id)?.status).toBe("completed");
    expect(getRequest(normal.id)?.status).toBe("queued");
  });

  test("enforces a single active execution slot", async () => {
    const request = createQueuedRequest();
    const dispatcher = new Dispatcher();

    let release!: () => void;

    const execution = dispatcher.runNext(
      () => new Promise<void>((resolve) => {
        release = resolve;
      }),
    );

    expect(dispatcher.active).toBe(request.id);

    const secondExecution = await dispatcher.runNext(async () => {});

    expect(secondExecution).toBeNull();

    release();
    await execution;

    expect(dispatcher.active).toBeNull();
  });

  test("marks failed executions as failed", async () => {
    const request = createQueuedRequest();
    const dispatcher = new Dispatcher();

    await expect(
      dispatcher.runNext(async () => {
        throw new Error("Execution failed");
      }),
    ).rejects.toThrow("Execution failed");

    expect(getRequest(request.id)?.status).toBe("failed");
    expect(dispatcher.active).toBeNull();
  });

  test("cancels an active request cooperatively", async () => {
    const request = createQueuedRequest();
    const dispatcher = new Dispatcher();

    let started!: () => void;

    const startedPromise = new Promise<void>((resolve) => {
      started = resolve;
    });

    const execution = dispatcher.runNext(
      async (_request, signal) => {
        started();

        await new Promise<void>((resolve) => {
          signal.addEventListener("abort", () => resolve(), {
            once: true,
          });
        });
      },
    );

    await startedPromise;

    const cancelled = dispatcher.cancel(request.id);

    expect(cancelled.status).toBe("cancelled");

    await execution;

    expect(getRequest(request.id)?.status).toBe("cancelled");
    expect(dispatcher.active).toBeNull();
  });

  test("returns null when the queue is empty", async () => {
    const dispatcher = new Dispatcher();

    const result = await dispatcher.runNext(async () => {});

    expect(result).toBeNull();
  });
});
