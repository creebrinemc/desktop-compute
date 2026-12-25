import {
  cancelRequest,
  getRequest,
  transitionRequest,
  RequestNotFoundError,
  InvalidTransitionError,
} from "../requests/manager";
import type { AgentRequest } from "../requests/types";
import { getNextRequest } from "./queue";

export type RequestExecutor = (
  request: AgentRequest,
  signal: AbortSignal,
) => Promise<void>;

export class Dispatcher {
  private activeRequestId: string | null = null;
  private activeController: AbortController | null = null;

  get active(): string | null {
    return this.activeRequestId;
  }

  async runNext(
    executor: RequestExecutor,
    timeoutMs = 120_000,
  ): Promise<AgentRequest | null> {
    if (this.activeRequestId !== null) {
      return null;
    }

    const next = getNextRequest();

    if (!next) {
      return null;
    }

    const controller = new AbortController();
    let timedOut = false;

    this.activeRequestId = next.id;
    this.activeController = controller;

    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error("Request execution timed out"));
    }, timeoutMs);

    try {
      const running = transitionRequest(next.id, "running");

      await executor(running, controller.signal);

      const current = getRequest(next.id);

      if (current?.status === "running") {
        return transitionRequest(next.id, "completed");
      }

      return current ?? null;
    } catch (error) {
      const current = getRequest(next.id);

      if (current?.status === "running") {
        transitionRequest(next.id, "failed");
      }

      if (timedOut) {
        return getRequest(next.id) ?? null;
      }

      if (!controller.signal.aborted) {
        throw error;
      }

      return getRequest(next.id) ?? null;
    } finally {
      clearTimeout(timeout);
      this.activeRequestId = null;
      this.activeController = null;
    }
  }

  cancel(id: string): AgentRequest {
    const current = getRequest(id);

    if (!current) {
      throw new RequestNotFoundError(id);
    }

    if (current.status === "queued") {
      return cancelRequest(id);
    }

    if (
      current.status === "running" &&
      this.activeRequestId === id &&
      this.activeController
    ) {
      this.activeController.abort();
      return cancelRequest(id);
    }

    throw new InvalidTransitionError(current.status, "cancelled");
  }
}
