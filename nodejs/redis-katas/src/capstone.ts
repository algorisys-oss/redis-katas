import { redis } from "./redis.js";

export async function enqueueJob(jobId: string): Promise<number> {
  return redis.lpush("jobs", jobId);
}

export async function dequeueJob(): Promise<string | null> {
  return redis.rpop("jobs");
}

export async function listJobs(): Promise<string[]> {
  return redis.lrange("jobs", 0, -1);
}

export async function refreshCachedUser(
  userId: number,
  source: Record<string, unknown>,
  ttlSeconds: number,
): Promise<void> {
  const key = `cache:user:${userId}`;
  await redis.del(key);
  await redis.set(key, JSON.stringify(source), "EX", ttlSeconds);
}
