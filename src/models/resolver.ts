import type { ExecutionProvider } from "../providers/interface";
import {
  ProviderNotFoundError,
  ProviderRegistry,
} from "../providers/registry";
import type { ModelProfile } from "./profiles";
import {
  ModelProfileNotFoundError,
  ModelRegistry,
} from "./registry";

export interface ResolvedModel {
  profile: ModelProfile;
  provider: ExecutionProvider;
}

export class ModelResolver {
  constructor(
    private readonly models: ModelRegistry,
    private readonly providers: ProviderRegistry,
  ) {}

  resolve(profileId: string): ResolvedModel {
    const profile = this.models.get(profileId);
    const provider = this.providers.get(profile.providerId);

    return { profile, provider };
  }
}
