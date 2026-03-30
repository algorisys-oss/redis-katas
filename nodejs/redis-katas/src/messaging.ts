import { redis, createClient } from "./redis.js";

export async function publish(
  channel: string,
  message: string,
): Promise<number> {
  return redis.publish(channel, message);
}

export async function subscribeAndReceive(
  channel: string,
  message: string,
): Promise<{ published: number; received: string }> {
  const subscriber = createClient();

  try {
    const messagePromise = new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error("no message received")),
        2000,
      );
      subscriber.on("message", (_ch: string, payload: string) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    await subscriber.subscribe(channel);
    const published = await redis.publish(channel, message);
    const received = await messagePromise;
    return { published, received };
  } finally {
    subscriber.disconnect();
  }
}

export async function streamAdd(
  streamKey: string,
  fields: Record<string, string>,
): Promise<string> {
  const args = Object.entries(fields).flat();
  const id = await redis.xadd(streamKey, "*", ...args);
  return id!;
}

export async function streamRead(
  streamKey: string,
  fromId = "0-0",
  count = 10,
): Promise<unknown> {
  return redis.xread("COUNT", count, "STREAMS", streamKey, fromId);
}
