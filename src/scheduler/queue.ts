import { listQueuedRequests } from "../requests/manager";
import { rankRequests } from "./priority";
import type { AgentRequest } from "../requests/types";

export function getQueue(): AgentRequest[] {
  return rankRequests(listQueuedRequests());
}

export function getNextRequest(): AgentRequest | undefined {
  return getQueue()[0];
}

export function getQueueStats() {
  const requests = listQueuedRequests();

  return {
    total: requests.length,
    critical: requests.filter((r) => r.priority === "critical").length,
    high: requests.filter((r) => r.priority === "high").length,
    normal: requests.filter((r) => r.priority === "normal").length,
    low: requests.filter((r) => r.priority === "low").length,
  };
}
