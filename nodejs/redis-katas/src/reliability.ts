import { redis } from "./redis.js";

export async function setStage(
  workflowId: string,
  stage: string,
): Promise<string | null> {
  return redis.set(`workflow:${workflowId}:stage`, stage);
}

export async function getStage(workflowId: string): Promise<string | null> {
  return redis.get(`workflow:${workflowId}:stage`);
}

export async function claimIdempotency(
  requestId: string,
  ttlSeconds: number,
): Promise<boolean> {
  const result = await redis.set(
    `idempotency:${requestId}`,
    "done",
    "EX",
    ttlSeconds,
    "NX",
  );
  return result === "OK";
}
