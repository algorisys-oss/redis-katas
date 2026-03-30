import { redis } from "./redis.js";

export async function pushRecentJob(
  queueKey: string,
  jobId: string,
): Promise<number> {
  return redis.lpush(queueKey, jobId);
}

export async function appendJob(
  queueKey: string,
  jobId: string,
): Promise<number> {
  return redis.rpush(queueKey, jobId);
}

export async function popNextJob(queueKey: string): Promise<string | null> {
  return redis.lpop(queueKey);
}

export async function listJobs(queueKey: string): Promise<string[]> {
  return redis.lrange(queueKey, 0, -1);
}

export async function addTag(tagsKey: string, tag: string): Promise<number> {
  return redis.sadd(tagsKey, tag);
}

export async function listTags(tagsKey: string): Promise<string[]> {
  const members = await redis.smembers(tagsKey);
  return members.sort();
}

export async function tagMember(
  tagsKey: string,
  tag: string,
): Promise<boolean> {
  const result = await redis.sismember(tagsKey, tag);
  return result === 1;
}

export async function recordScore(
  leaderboardKey: string,
  member: string,
  score: number,
): Promise<number> {
  return redis.zadd(leaderboardKey, score, member);
}

export async function topScores(
  leaderboardKey: string,
  limit = 10,
): Promise<string[]> {
  return redis.zrevrange(leaderboardKey, 0, limit - 1, "WITHSCORES");
}

export async function profilePut(
  profileKey: string,
  fields: Record<string, string>,
): Promise<number> {
  const args = Object.entries(fields).flat();
  return redis.hset(profileKey, ...args);
}

export async function profileGet(
  profileKey: string,
  field: string,
): Promise<string | null> {
  return redis.hget(profileKey, field);
}

export async function profileAll(
  profileKey: string,
): Promise<Record<string, string>> {
  return redis.hgetall(profileKey);
}
