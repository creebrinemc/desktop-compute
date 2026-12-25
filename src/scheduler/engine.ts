import type { ExecutionProvider } from "../providers/interface";
import { Dispatcher } from "./dispatcher";

export interface SchedulerEngineOptions {
  pollIntervalMs?: number;
  requestTimeoutMs?: number;
  onError?: (error: unknown) => void;
}

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export class SchedulerEngine {
  private running = false;
  private loopPromise: Promise<void> | null = null;

  private readonly pollIntervalMs: number;
  private readonly requestTimeoutMs: number;
  private readonly onError: (error: unknown) => void;

  constructor(
    private readonly dispatcher: Dispatcher,
    private readonly provider: ExecutionProvider,
    options: SchedulerEngineOptions = {},
  ) {
    this.pollIntervalMs = options.pollIntervalMs ?? 500;
    this.requestTimeoutMs = options.requestTimeoutMs ?? 120_000;
    this.onError = options.onError ?? (() => {});
  }

  get isRunning(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) return;

    this.running = true;
    this.loopPromise = this.runLoop();
  }

  async stop(): Promise<void> {
    this.running = false;

    if (this.loopPromise) {
      await this.loopPromise;
      this.loopPromise = null;
    }
  }

  private async runLoop(): Promise<void> {
    while (this.running) {
      try {
        const result = await this.dispatcher.runNext(
          async (request, signal) => {
            await this.provider.execute(request, { signal });
          },
          this.requestTimeoutMs,
        );

        if (!result) {
          await delay(this.pollIntervalMs);
        }
      } catch (error) {
        this.onError(error);
        await delay(this.pollIntervalMs);
      }
    }
  }
}
