import { redis } from "./redis.js";

export async function trackingInfo(): Promise<unknown> {
  try {
    return await redis.call("CLIENT", "TRACKINGINFO");
  } catch (err) {
    return { error: `Tracking not available: ${(err as Error).message}` };
  }
}

export async function clientId(): Promise<number> {
  return redis.call("CLIENT", "ID") as Promise<number>;
}

export async function enableTracking(): Promise<unknown> {
  try {
    return await redis.call("CLIENT", "TRACKING", "ON");
  } catch (err) {
    return { error: `Tracking not available: ${(err as Error).message}` };
  }
}

export async function disableTracking(): Promise<unknown> {
  try {
    return await redis.call("CLIENT", "TRACKING", "OFF");
  } catch (err) {
    return { error: `Tracking not available: ${(err as Error).message}` };
  }
}
