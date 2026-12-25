import {
  ModelProfileSchema,
  type ModelProfile,
} from "./profiles";

export class ModelProfileNotFoundError extends Error {
  constructor(id: string) {
    super(`Model profile '${id}' was not found`);
    this.name = "ModelProfileNotFoundError";
  }
}

export class DuplicateModelProfileError extends Error {
  constructor(id: string) {
    super(`Model profile '${id}' is already registered`);
    this.name = "DuplicateModelProfileError";
  }
}

export class ModelRegistry {
  private readonly profiles = new Map<string, ModelProfile>();

  register(profile: ModelProfile): void {
    const validated = ModelProfileSchema.parse(profile);

    if (this.profiles.has(validated.id)) {
      throw new DuplicateModelProfileError(validated.id);
    }

    this.profiles.set(validated.id, validated);
  }

  get(id: string): ModelProfile {
    const profile = this.profiles.get(id);

    if (!profile) {
      throw new ModelProfileNotFoundError(id);
    }

    return { ...profile, capabilities: [...profile.capabilities] };
  }

  has(id: string): boolean {
    return this.profiles.has(id);
  }

  list(): ModelProfile[] {
    return [...this.profiles.values()].map((profile) => ({
      ...profile,
      capabilities: [...profile.capabilities],
    }));
  }

  unregister(id: string): boolean {
    return this.profiles.delete(id);
  }
}
