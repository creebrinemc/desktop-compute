import { describe, expect, test } from "bun:test";
import {
  createRequest,
  getRequest,
  transitionRequest,
  cancelRequest,
  InvalidTransitionError,
  RequestNotFoundError,
} from "../src/requests/manager";

const sampleRequest = () => createRequest({
  agentId: "jarvis",
  conversationId: "test-conversation",
  modelProfile: "general",
  priority: "normal",
  payload: { message: "Hello Desktop Compute" },
});

describe("Request Manager", () => {
  test("creates and persists a request", () => {
    const created = sampleRequest();
    const stored = getRequest(created.id);

    expect(stored).toBeDefined();
    expect(stored?.agentId).toBe("jarvis");
    expect(stored?.status).toBe("queued");
    expect(JSON.parse(stored!.payload).message).toBe(
      "Hello Desktop Compute",
    );
  });

  test("transitions queued request to running", () => {
    const created = sampleRequest();
    const updated = transitionRequest(created.id, "running");

    expect(updated.status).toBe("running");
  });

  test("completes a running request", () => {
    const created = sampleRequest();

    transitionRequest(created.id, "running");
    const completed = transitionRequest(created.id, "completed");

    expect(completed.status).toBe("completed");
  });

  test("cancels a queued request", () => {
    const created = sampleRequest();
    const cancelled = cancelRequest(created.id);

    expect(cancelled.status).toBe("cancelled");
  });

  test("rejects invalid state transitions", () => {
    const created = sampleRequest();

    transitionRequest(created.id, "running");

    expect(() =>
      transitionRequest(created.id, "running"),
    ).toThrow(InvalidTransitionError);
  });

  test("rejects unknown request IDs", () => {
    expect(() =>
      cancelRequest("does-not-exist"),
    ).toThrow(RequestNotFoundError);
  });
});

describe("Request Recovery", () => {
  test("marks running requests as interrupted after restart", async () => {
    const {
      recoverInterruptedRequests,
    } = await import("../src/requests/manager");

    const created = sampleRequest();

    transitionRequest(created.id, "running");

    const recovered = recoverInterruptedRequests();

    expect(recovered).toBeGreaterThanOrEqual(1);
    expect(getRequest(created.id)?.status).toBe("interrupted");
  });
});
