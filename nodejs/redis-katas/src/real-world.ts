import { redis } from "./redis.js";

// ── Login attempt tracker ──────────────────────────────────

const loginScript = `
local fails = redis.call('INCR', KEYS[1])
if fails == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
if fails >= tonumber(ARGV[1]) then
  redis.call('SET', KEYS[2], '1', 'EX', ARGV[3])
end
local locked = redis.call('EXISTS', KEYS[2])
return {fails, locked}
`;

export async function recordLoginFailure(
  userId: string,
  maxAttempts: number,
  windowSeconds: number,
  lockoutSeconds: number,
): Promise<[number, number]> {
  const result = await redis.eval(
    loginScript,
    2,
    `login-fail:${userId}`,
    `account-locked:${userId}`,
    String(maxAttempts),
    String(windowSeconds),
    String(lockoutSeconds),
  );
  return result as [number, number];
}

export async function isLocked(userId: string): Promise<boolean> {
  return (await redis.exists(`account-locked:${userId}`)) === 1;
}

export async function resetLoginFailures(userId: string): Promise<number> {
  return redis.del(`login-fail:${userId}`);
}

// ── Sliding window rate limiter ────────────────────────────

const rateScript = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local request_id = ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  return {0, count}
end
redis.call('ZADD', key, now, request_id)
redis.call('EXPIRE', key, math.ceil(window / 1000))
return {1, count + 1}
`;

export async function slidingRateCheck(
  key: string,
  windowMs: number,
  limit: number,
  requestId: string,
): Promise<{ allowed: boolean; count: number }> {
  const now = Date.now();
  const result = (await redis.eval(
    rateScript,
    1,
    `rate:${key}`,
    String(now),
    String(windowMs),
    String(limit),
    requestId,
  )) as [number, number];
  return { allowed: result[0] === 1, count: result[1] };
}

// ── Counters dashboard ─────────────────────────────────────

export async function recordPageView(
  page: string,
  date: string,
): Promise<number> {
  return redis.incr(`pageview:${page}:${date}`);
}

export async function recordUniqueVisitor(
  page: string,
  date: string,
  userId: string,
): Promise<number> {
  return redis.pfadd(`uv:${page}:${date}`, userId);
}

export async function markActive(
  minuteBucket: string,
  userId: number,
): Promise<number> {
  return redis.setbit(`online:${minuteBucket}`, userId, 1);
}

export async function dashboard(
  page: string,
  date: string,
  minuteBuckets: string[],
): Promise<{ pageViews: string | null; uniqueVisitors: number; activeUsers: number }> {
  const pipe = redis.pipeline();
  pipe.get(`pageview:${page}:${date}`);
  pipe.pfcount(`uv:${page}:${date}`);
  pipe.call(
    "BITOP",
    "OR",
    "online:dashboard",
    ...minuteBuckets.map((b) => `online:${b}`),
  );
  pipe.bitcount("online:dashboard");
  const results = await pipe.exec();
  return {
    pageViews: results![0][1] as string | null,
    uniqueVisitors: results![1][1] as number,
    activeUsers: results![3][1] as number,
  };
}

// ── Feature flags ──────────────────────────────────────────

export async function setFeatureFlag(
  name: string,
  enabled: boolean,
): Promise<string | null> {
  return redis.set(`feature:${name}:enabled`, enabled ? "1" : "0");
}

export async function addFeatureUser(
  name: string,
  userId: string,
): Promise<number> {
  return redis.sadd(`feature:${name}:users`, userId);
}

export async function removeFeatureUser(
  name: string,
  userId: string,
): Promise<number> {
  return redis.srem(`feature:${name}:users`, userId);
}

export async function setFeaturePercent(
  name: string,
  percent: number,
): Promise<string | null> {
  return redis.set(`feature:${name}:percent`, String(percent));
}

export async function checkFeature(
  name: string,
  userId: string,
): Promise<boolean> {
  const pipe = redis.pipeline();
  pipe.get(`feature:${name}:enabled`);
  pipe.sismember(`feature:${name}:users`, userId);
  pipe.get(`feature:${name}:percent`);
  const results = await pipe.exec();

  const enabled = results![0][1] as string | null;
  const isMember = results![1][1] as number;
  const percent = results![2][1] as string | null;

  if (enabled === "0" || enabled === null) return false;
  if (isMember === 1) return true;
  if (percent !== null) {
    const bucket = simpleHash(userId) % 100;
    return bucket < Number(percent);
  }
  return false;
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

// ── Autocomplete ───────────────────────────────────────────

export async function autocompleteAdd(
  index: string,
  terms: string[],
): Promise<number> {
  const args: (string | number)[] = [];
  for (const term of terms) {
    args.push(0, term);
  }
  return redis.zadd(`autocomplete:${index}`, ...args);
}

export async function autocompleteQuery(
  index: string,
  prefix: string,
  limit = 10,
): Promise<string[]> {
  return redis.call(
    "ZRANGEBYLEX",
    `autocomplete:${index}`,
    `[${prefix}`,
    `[${prefix}\xff`,
    "LIMIT",
    "0",
    String(limit),
  ) as Promise<string[]>;
}

export async function autocompleteRemove(
  index: string,
  term: string,
): Promise<number> {
  return redis.zrem(`autocomplete:${index}`, term);
}
