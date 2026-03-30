import { redis } from "./redis.js";

export async function clusterInfo(): Promise<{
  result?: string;
  error?: string;
}> {
  try {
    const result = await redis.cluster("INFO");
    return { result: result as string };
  } catch (err) {
    return {
      error: `Cluster mode not enabled in this environment: ${(err as Error).message}`,
    };
  }
}

export function keyslot(key: string): number {
  const tag = hashtag(key);
  return crc16(tag) % 16_384;
}

function hashtag(key: string): string {
  const match = key.match(/\{([^}]+)\}/);
  return match?.[1] ?? key;
}

function crc16(str: string): number {
  let crc = 0;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}
