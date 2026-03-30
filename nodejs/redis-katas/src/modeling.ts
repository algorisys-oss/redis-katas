import { redis } from "./redis.js";

export async function storeSession(
  sessionId: string,
  userId: string,
  status: string,
  ttlSeconds: number,
): Promise<void> {
  await redis.hset(`session:${sessionId}`, "user_id", userId, "status", status);
  await redis.sadd(`user-sessions:${userId}`, `session:${sessionId}`);
  await redis.expire(`session:${sessionId}`, ttlSeconds);
}

export async function fetchSession(
  sessionId: string,
): Promise<Record<string, string>> {
  return redis.hgetall(`session:${sessionId}`);
}

export async function userSessions(userId: string): Promise<string[]> {
  return redis.smembers(`user-sessions:${userId}`);
}

export async function sessionTtl(sessionId: string): Promise<number> {
  return redis.ttl(`session:${sessionId}`);
}

export async function deleteSession(
  sessionId: string,
  userId: string,
): Promise<void> {
  await redis.del(`session:${sessionId}`);
  await redis.srem(`user-sessions:${userId}`, `session:${sessionId}`);
}
