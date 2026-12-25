import type { AgentRequest } from "../requests/types";

export interface ExecutionContext {
  signal: AbortSignal;
}

export interface ExecutionResult {
  text: string;
  metadata?: Record<string, unknown>;
}

export interface ExecutionProvider {
  readonly id: string;

  execute(
    request: AgentRequest,
    context: ExecutionContext,
  ): Promise<ExecutionResult | void>;

  healthCheck?(): Promise<void>;
}
