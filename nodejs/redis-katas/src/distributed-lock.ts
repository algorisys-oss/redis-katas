import { redis } from "./redis.js";

export async function acquireQuorum(
  lockName: string,
  token: string,
  ttlSeconds: number,
  nodes: string[],
): Promise<{ results: [string, string | null][]; quorum: number; acquired: boolean }> {
  const results = await Promise.all(
    nodes.map(async (node): Promise<[string, string | null]> => {
      const key = `${node}:${lockName}`;
      const result = await redis.set(key, token, "EX", ttlSeconds, "NX");
      return [key, result];
    }),
  );

  const quorum = results.filter(([, r]) => r === "OK").length;
  const majority = Math.floor(nodes.length / 2) + 1;

  return { results, quorum, acquired: quorum >= majority };
}

export async function releaseAll(
  lockName: string,
  nodes: string[],
): Promise<number[]> {
  return Promise.all(nodes.map((node) => redis.del(`${node}:${lockName}`)));
}
