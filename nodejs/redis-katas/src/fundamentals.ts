import { redis } from "./redis.js";

export async function set(key: string, value: string): Promise<string | null> {
  return redis.set(key, value);
}

export async function get(key: string): Promise<string | null> {
  return redis.get(key);
}

export async function incr(key: string): Promise<number> {
  return redis.incr(key);
}

export async function setWithTtl(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<string | null> {
  return redis.set(key, value, "EX", ttlSeconds);
}

export async function ttl(key: string): Promise<number> {
  return redis.ttl(key);
}

export async function del(key: string): Promise<number> {
  return redis.del(key);
}
