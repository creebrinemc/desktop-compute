import type { ModelProfile } from "./profiles";
import type {
  ModelRuntime,
  ModelStatus,
} from "./runtime";

export class ModelLifecycleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelLifecycleError";
  }
}

export class ModelLifecycleManager {
  private status: ModelStatus = {
    state: "unloaded",
    profileId: null,
    error: null,
  };

  constructor(private readonly runtime: ModelRuntime) {}

  getStatus(): ModelStatus {
    return { ...this.status };
  }

  async load(profile: ModelProfile): Promise<void> {
    if (this.status.state === "ready") {
      if (this.status.profileId === profile.id) return;

      throw new ModelLifecycleError(
        `Model '${this.status.profileId}' is already loaded`,
      );
    }

    if (
      this.status.state === "loading" ||
      this.status.state === "unloading"
    ) {
      throw new ModelLifecycleError(
        `Cannot load while model state is '${this.status.state}'`,
      );
    }

    this.status = {
      state: "loading",
      profileId: profile.id,
      error: null,
    };

    try {
      await this.runtime.load(profile);

      this.status = {
        state: "ready",
        profileId: profile.id,
        error: null,
      };
    } catch (error) {
      this.status = {
        state: "error",
        profileId: profile.id,
        error: error instanceof Error ? error.message : String(error),
      };

      throw error;
    }
  }

  async unload(): Promise<void> {
    if (this.status.state === "unloaded") return;

    if (
      this.status.state === "loading" ||
      this.status.state === "unloading"
    ) {
      throw new ModelLifecycleError(
        `Cannot unload while model state is '${this.status.state}'`,
      );
    }

    const profileId = this.status.profileId;

    if (!profileId) {
      throw new ModelLifecycleError(
        "Cannot unload without an active profile",
      );
    }

    this.status = {
      state: "unloading",
      profileId,
      error: null,
    };

    try {
      await this.runtime.unloadProfile(profileId);

      this.status = {
        state: "unloaded",
        profileId: null,
        error: null,
      };
    } catch (error) {
      this.status = {
        state: "error",
        profileId,
        error: error instanceof Error ? error.message : String(error),
      };

      throw error;
    }
  }
}
