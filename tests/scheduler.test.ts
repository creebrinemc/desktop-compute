import { describe, expect, test } from "bun:test";
import { rankRequests, getEffectivePriority } from "../src/scheduler/priority";
import type { AgentRequest } from "../src/requests/types";

const now = 1_800_000_000_000;

function makeRequest(
  id: string,
  priority: AgentRequest["priority"],
  ageMs = 0,
): AgentRequest {
  return {
    id,
    agentId: "test-agent",
    conversationId: null,
    modelProfile: "general",
    priority,
    status: "queued",
    payload: "{}",
    createdAt: now - ageMs,
    updatedAt: now - ageMs,
  };
}

describe("Priority Engine", () => {
  test("orders requests by priority", () => {
    const requests = [
      makeRequest("low", "low"),
      makeRequest("normal", "normal"),
      makeRequest("critical", "critical"),
      makeRequest("high", "high"),
    ];

    expect(rankRequests(requests, now).map((r) => r.id)).toEqual([
      "critical",
      "high",
      "normal",
      "low",
    ]);
  });

  test("promotes old requests through priority aging", () => {
    const oldLow = makeRequest("old-low", "low", 180_000);
    const freshHigh = makeRequest("fresh-high", "high");

    const ranked = rankRequests([freshHigh, oldLow], now);

    expect(ranked[0]?.id).toBe("old-low");
  });

  test("never promotes above critical priority", () => {
    const oldCritical = makeRequest("critical", "critical", 600_000);

    expect(getEffectivePriority(oldCritical, now)).toBe(0);
  });

  test("uses FIFO when effective priorities match", () => {
    const older = makeRequest("older", "normal", 10_000);
    const newer = makeRequest("newer", "normal", 5_000);

    const ranked = rankRequests([newer, older], now);

    expect(ranked.map((r) => r.id)).toEqual(["older", "newer"]);
  });

  test("does not mutate the original request array", () => {
    const requests = [
      makeRequest("low", "low"),
      makeRequest("critical", "critical"),
    ];

    rankRequests(requests, now);

    expect(requests.map((r) => r.id)).toEqual(["low", "critical"]);
  });
});
