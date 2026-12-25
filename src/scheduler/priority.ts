import type { AgentRequest, RequestPriority } from "../requests/types";

const PRIORITY_RANK: Record<RequestPriority, number> = {
  critical: 0,
  high: 1,
  normal: 2,
  low: 3,
};

export const AGING_INTERVAL_MS = 60_000;

export function getEffectivePriority(
  request: AgentRequest,
  now = Date.now(),
): number {
  const baseRank = PRIORITY_RANK[request.priority];
  const waitingTime = Math.max(0, now - request.createdAt);
  const promotions = Math.floor(waitingTime / AGING_INTERVAL_MS);

  return Math.max(0, baseRank - promotions);
}

export function rankRequests(
  requests: AgentRequest[],
  now = Date.now(),
): AgentRequest[] {
  return [...requests].sort((a, b) => {
    const priorityDifference =
      getEffectivePriority(a, now) - getEffectivePriority(b, now);

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    // FIFO when effective priorities are equal.
    return a.createdAt - b.createdAt;
  });
}

export function selectNextRequest(
  requests: AgentRequest[],
  now = Date.now(),
): AgentRequest | undefined {
  return rankRequests(requests, now)[0];
}
