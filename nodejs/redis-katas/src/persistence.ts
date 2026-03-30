import { redis } from "./redis.js";

export async function inspectPersistence(): Promise<{
  appendonly: string[];
  save: string[];
}> {
  const appendonly = await redis.config("GET", "appendonly");
  const save = await redis.config("GET", "save");
  return {
    appendonly: Array.isArray(appendonly) ? appendonly : [],
    save: Array.isArray(save) ? save : [],
  };
}

export async function saveSnapshot(): Promise<{
  before: number;
  saveResult: string;
  after: number;
}> {
  const before = await redis.lastsave();
  const saveResult = await redis.save();
  const after = await redis.lastsave();
  return { before, saveResult, after };
}
