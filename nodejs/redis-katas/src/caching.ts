import { redis } from "./redis.js";

export function sourceUser(id: number): Record<string, unknown> {
  if (id === 42) return { id: 42, name: "Rajesh", role: "student" };
  return { id: null, name: "unknown", role: "unknown" };
}

export async function cacheGet(key: string): Promise<string | null> {
  return redis.get(key);
}

export async function cacheSet(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<string | null> {
  return redis.set(key, value, "EX", ttlSeconds);
}

export async function cacheInvalidate(key: string): Promise<number> {
  return redis.del(key);
}
