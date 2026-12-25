import type { AgentRequest } from "../requests/types";
import {
  getRequestResult,
  saveRequestResult,
} from "../requests/results";
import type {
  ExecutionContext,
  ExecutionResult,
} from "../providers/interface";
import { checkProviderHealth } from "../providers/health";
import { ModelLifecycleManager } from "../models/lifecycle";
import { ModelCoordinator } from "../models/coordinator";
import { ModelResolver } from "../models/resolver";

export class ModelExecutionService {
  private inferenceBusy = false;
  private readonly coordinator: ModelCoordinator;

  constructor(
    private readonly resolver: ModelResolver,
    lifecycle: ModelLifecycleManager,
  ) {
    this.coordinator = new ModelCoordinator(
      resolver,
      lifecycle,
      () => this.inferenceBusy,
    );
  }

  async execute(
    request: AgentRequest,
    context: ExecutionContext,
  ): Promise<ExecutionResult> {
    if (this.inferenceBusy) {
      throw new Error("Another inference execution is already active");
    }

    if (getRequestResult(request.id)) {
      throw new Error(`Request '${request.id}' already has a result`);
    }

    if (context.signal.aborted) {
      throw context.signal.reason ?? new Error("Execution aborted");
    }

    const { provider } = this.resolver.resolve(request.modelProfile);
    const health = await checkProviderHealth(provider);

    if (health.status === "unavailable") {
      throw new Error(
        `Provider '${provider.id}' is unavailable: ${health.error}`,
      );
    }

    await this.coordinator.prepare(request.modelProfile);

    if (context.signal.aborted) {
      throw context.signal.reason ?? new Error("Execution aborted");
    }

    this.inferenceBusy = true;

    try {
      const result = await provider.execute(request, context);

      if (!result || typeof result.text !== "string") {
        throw new Error(
          `Provider '${provider.id}' returned no inference result`,
        );
      }

      return saveRequestResult(request.id, result)!;
    } finally {
      this.inferenceBusy = false;
    }
  }

  get isInferenceBusy(): boolean {
    return this.inferenceBusy;
  }
}
