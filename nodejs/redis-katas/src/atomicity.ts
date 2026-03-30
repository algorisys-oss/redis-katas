import { redis, createClient } from "./redis.js";

export async function naiveRaceCondition(): Promise<{
  trace: string[];
  finalValue: string | null;
}> {
  await redis.set("inventory:item-1", "1");

  const trace = await Promise.all(
    [1, 2].map(async (clientNum) => {
      const client = createClient();
      try {
        const value = await client.get("inventory:item-1");
        await new Promise((r) => setTimeout(r, 25));
        const next = Number(value) - 1;
        await client.set("inventory:item-1", String(next));
        return `client-${clientNum} read ${value} and wrote ${next}`;
      } finally {
        client.disconnect();
      }
    }),
  );

  const finalValue = await redis.get("inventory:item-1");
  return { trace, finalValue };
}

export async function watchConflict(): Promise<{
  watchedValue: string | null;
  conflict: number;
  execResult: null | (string | null)[];
}> {
  await redis.set("inventory:item-1", "2");

  const watcher = createClient();
  const contender = createClient();

  try {
    await watcher.watch("inventory:item-1");
    const watchedValue = await watcher.get("inventory:item-1");
    const conflict = await contender.decr("inventory:item-1");
    const multi = watcher.multi();
    multi.decr("inventory:item-1");
    const execResult = await multi.exec();
    return {
      watchedValue,
      conflict,
      execResult: execResult as null | (string | null)[],
    };
  } finally {
    watcher.disconnect();
    contender.disconnect();
  }
}
