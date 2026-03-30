import { redis } from "./redis.js";

export async function pipeline(
  commands: string[][],
): Promise<[Error | null, unknown][]> {
  const pipe = redis.pipeline();
  for (const cmd of commands) {
    (pipe as unknown as Record<string, Function>)[cmd[0]!.toLowerCase()](...cmd.slice(1));
  }
  return pipe.exec() as Promise<[Error | null, unknown][]>;
}

export async function hyperLogLogAdd(
  key: string,
  ...values: string[]
): Promise<number> {
  return redis.pfadd(key, ...values);
}

export async function hyperLogLogCount(key: string): Promise<number> {
  return redis.pfcount(key);
}

export async function setBit(
  key: string,
  offset: number,
  value: 0 | 1,
): Promise<number> {
  return redis.setbit(key, offset, value);
}

export async function getBit(key: string, offset: number): Promise<number> {
  return redis.getbit(key, offset);
}
