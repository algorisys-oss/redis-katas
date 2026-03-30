import { redis } from "./redis.js";

export async function memoryInfo(): Promise<string> {
  return redis.info("memory");
}

export async function keyspaceInfo(): Promise<string> {
  return redis.info("keyspace");
}

export async function slowlogGet(count = 5): Promise<unknown> {
  return redis.slowlog("GET", count);
}

export async function slowlogReset(): Promise<string> {
  return redis.slowlog("RESET") as Promise<string>;
}
