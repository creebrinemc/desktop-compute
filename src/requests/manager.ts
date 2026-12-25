import { eq } from "drizzle-orm";
import { db } from "../database/client";
import { agentRequests } from "../database/schema";
import {
  CreateRequestSchema,
  type AgentRequest,
  type CreateRequestInput,
  type RequestTransition,
} from "./types";

export class RequestNotFoundError extends Error {
  constructor(id: string) {
    super(`Request '${id}' was not found`);
    this.name = "RequestNotFoundError";
  }
}

export class InvalidTransitionError extends Error {
  constructor(from: string, to: string) {
    super(`Cannot transition request from '${from}' to '${to}'`);
    this.name = "InvalidTransitionError";
  }
}

const transitions: Record<string, string[]> = {
  queued: ["running", "cancelled"],
  running: ["completed", "failed", "cancelled", "interrupted"],
  completed: [],
  failed: [],
  cancelled: [],
};

export function createRequest(input: CreateRequestInput): AgentRequest {
  const validated = CreateRequestSchema.parse(input);
  const now = Date.now();

  const request: AgentRequest = {
    id: crypto.randomUUID(),
    agentId: validated.agentId,
    conversationId: validated.conversationId ?? null,
    modelProfile: validated.modelProfile,
    priority: validated.priority,
    status: "queued",
    payload: JSON.stringify(validated.payload),
    createdAt: now,
    updatedAt: now,
  };

  db.insert(agentRequests).values(request).run();

  return request;
}

export function getRequest(id: string): AgentRequest | undefined {
  return db
    .select()
    .from(agentRequests)
    .where(eq(agentRequests.id, id))
    .get() as AgentRequest | undefined;
}

export function transitionRequest(
  id: string,
  nextStatus: RequestTransition,
): AgentRequest {
  const current = getRequest(id);

  if (!current) {
    throw new RequestNotFoundError(id);
  }

  if (!transitions[current.status]?.includes(nextStatus)) {
    throw new InvalidTransitionError(current.status, nextStatus);
  }

  const updated = db
    .update(agentRequests)
    .set({
      status: nextStatus,
      updatedAt: Date.now(),
    })
    .where(eq(agentRequests.id, id))
    .returning()
    .get();

  if (!updated) {
    throw new RequestNotFoundError(id);
  }

  return updated as AgentRequest;
}

export function cancelRequest(id: string): AgentRequest {
  return transitionRequest(id, "cancelled");
}

export function listQueuedRequests(): AgentRequest[] {
  return db
    .select()
    .from(agentRequests)
    .where(eq(agentRequests.status, "queued"))
    .all() as AgentRequest[];
}


export function recoverInterruptedRequests(): number {
  const running = db
    .select()
    .from(agentRequests)
    .where(eq(agentRequests.status, "running"))
    .all();

  for (const request of running) {
    transitionRequest(request.id, "interrupted");
  }

  return running.length;
}
