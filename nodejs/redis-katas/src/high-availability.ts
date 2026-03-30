import { redis } from "./redis.js";

export async function replicationInfo(): Promise<string> {
  return redis.info("replication");
}

export async function role(): Promise<unknown[]> {
  return redis.role();
}

export async function sentinelMasters(): Promise<{
  result?: unknown;
  error?: string;
}> {
  try {
    const result = await redis.call("SENTINEL", "MASTERS");
    return { result };
  } catch (err) {
    return {
      error: `Sentinel not configured in this environment: ${(err as Error).message}`,
    };
  }
}
