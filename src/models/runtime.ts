import type { ModelProfile } from "./profiles";

export interface ModelRuntime {
  load(profile: ModelProfile): Promise<void>;
  unloadProfile(profileId: string): Promise<void>;
}

export type ModelState =
  | "unloaded"
  | "loading"
  | "ready"
  | "unloading"
  | "error";

export interface ModelStatus {
  state: ModelState;
  profileId: string | null;
  error: string | null;
}
