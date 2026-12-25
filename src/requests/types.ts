import { z } from "zod";

export const RequestPriority = z.enum([
  "critical",
  "high",
  "normal",
  "low",
]);

export const RequestStatus = z.enum([
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
  "interrupted",
]);

export const CreateRequestSchema = z.object({
  agentId: z.string().min(1).max(128),
  conversationId: z.string().max(128).optional(),
  modelProfile: z.string().min(1).max(128),
  priority: RequestPriority.default("normal"),
  payload: z.record(z.string(), z.unknown()),
});

export type CreateRequestInput = z.infer<typeof CreateRequestSchema>;
export type RequestPriority = z.infer<typeof RequestPriority>;
export type RequestStatus = z.infer<typeof RequestStatus>;

export type AgentRequest = {
  id: string;
  agentId: string;
  conversationId: string | null;
  modelProfile: string;
  priority: RequestPriority;
  status: RequestStatus;
  payload: string;
  createdAt: number;
  updatedAt: number;
};

export type RequestTransition =
  | "running"
  | "completed"
  | "failed"
  | "cancelled"
  | "interrupted";
