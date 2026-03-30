import { redis } from "./redis.js";

const rateLimiterScript = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
local ttl = redis.call('TTL', KEYS[1])
local allowed = current <= tonumber(ARGV[1])
return {allowed and 1 or 0, current, ttl}
`;

const stockDecrementScript = `
local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
local amount = tonumber(ARGV[1])
if stock < amount then
  return {'error', stock}
end
local remaining = stock - amount
redis.call('SET', KEYS[1], remaining)
return {'ok', remaining}
`;

export async function rateLimiter(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<[number, number, number]> {
  const result = await redis.eval(
    rateLimiterScript,
    1,
    key,
    String(limit),
    String(windowSeconds),
  );
  return result as [number, number, number];
}

export async function stockDecrement(
  key: string,
  amount: number,
): Promise<[string, number]> {
  const result = await redis.eval(
    stockDecrementScript,
    1,
    key,
    String(amount),
  );
  return result as [string, number];
}
