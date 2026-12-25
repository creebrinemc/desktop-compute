import type { ExecutionProvider } from "./interface";

export class ProviderNotFoundError extends Error {
  constructor(id: string) {
    super(`Execution provider '${id}' was not found`);
    this.name = "ProviderNotFoundError";
  }
}

export class DuplicateProviderError extends Error {
  constructor(id: string) {
    super(`Execution provider '${id}' is already registered`);
    this.name = "DuplicateProviderError";
  }
}

export class ProviderRegistry {
  private readonly providers = new Map<string, ExecutionProvider>();

  register(provider: ExecutionProvider): void {
    if (this.providers.has(provider.id)) {
      throw new DuplicateProviderError(provider.id);
    }

    this.providers.set(provider.id, provider);
  }

  get(id: string): ExecutionProvider {
    const provider = this.providers.get(id);

    if (!provider) {
      throw new ProviderNotFoundError(id);
    }

    return provider;
  }

  has(id: string): boolean {
    return this.providers.has(id);
  }

  list(): string[] {
    return [...this.providers.keys()];
  }

  unregister(id: string): boolean {
    return this.providers.delete(id);
  }
}
