import { Dispatcher } from "./dispatcher";

// One dispatcher instance per Desktop Compute process.
export const dispatcher = new Dispatcher();

export const schedulerConfig = {
  maxConcurrency: 1,
  executionProvider: "not_configured" as const,
};
