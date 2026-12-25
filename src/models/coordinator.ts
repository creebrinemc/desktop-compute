import { ModelResolver } from "./resolver";
import { ModelLifecycleManager, ModelLifecycleError } from "./lifecycle";
import type { ModelProfile } from "./profiles";

export class ModelCoordinator {
  constructor(
    private readonly resolver: ModelResolver,
    private readonly lifecycle: ModelLifecycleManager,
    private readonly isInferenceBusy: () => boolean,
  ) {}

  async prepare(profileId: string): Promise<ModelProfile> {
    const { profile } = this.resolver.resolve(profileId);
    const status = this.lifecycle.getStatus();

    if (status.state === "ready" && status.profileId === profileId) {
      return profile;
    }

    if (this.isInferenceBusy()) {
      throw new ModelLifecycleError(
        "Cannot switch models while inference is active",
      );
    }

    if (status.state === "error") {
      throw new ModelLifecycleError(
        "Model runtime is in an error state and requires recovery",
      );
    }

    if (status.state === "ready") {
      await this.lifecycle.unload();
    }

    await this.lifecycle.load(profile);

    return profile;
  }
}
