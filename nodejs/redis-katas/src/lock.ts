import { redis } from "./redis.js";

const unlockScript = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`;

export async function acquire(
  key: string,
  token: string,
  ttlSeconds: number,
): Promise<boolean> {
  const result = await redis.set(key, token, "EX", ttlSeconds, "NX");
  return result === "OK";
}

export async function release(key: string, token: string): Promise<boolean> {
  const result = await redis.eval(unlockScript, 1, key, token);
  return result === 1;
}

export async function ttl(key: string): Promise<number> {
  return redis.ttl(key);
}
