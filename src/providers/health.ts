import type { ExecutionProvider } from "./interface";

export type ProviderHealthStatus =
  | "healthy"
  | "unavailable"
  | "unsupported";

export interface ProviderHealthResult {
  providerId: string;
  status: ProviderHealthStatus;
  checkedAt: number;
  error: string | null;
}

export async function checkProviderHealth(
  provider: ExecutionProvider,
): Promise<ProviderHealthResult> {
  const checkedAt = Date.now();

  if (!provider.healthCheck) {
    return {
      providerId: provider.id,
      status: "unsupported",
      checkedAt,
      error: null,
    };
  }

  try {
    await provider.healthCheck();

    return {
      providerId: provider.id,
      status: "healthy",
      checkedAt,
      error: null,
    };
  } catch (error) {
    return {
      providerId: provider.id,
      status: "unavailable",
      checkedAt,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
