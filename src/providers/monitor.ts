import type { ProviderRegistry } from "./registry";
import {
  checkProviderHealth,
  type ProviderHealthResult,
} from "./health";

export class ProviderMonitor {
  constructor(private readonly registry: ProviderRegistry) {}

  async check(id: string): Promise<ProviderHealthResult> {
    const provider = this.registry.get(id);
    return checkProviderHealth(provider);
  }

  async checkAll(): Promise<ProviderHealthResult[]> {
    const providerIds = this.registry.list();

    return Promise.all(
      providerIds.map((id) => this.check(id)),
    );
  }
}
