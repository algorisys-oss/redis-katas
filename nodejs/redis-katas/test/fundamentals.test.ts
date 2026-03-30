import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { redis } from "../src/redis.js";
import * as fundamentals from "../src/fundamentals.js";

beforeEach(async () => {
  await redis.flushdb();
});

afterAll(() => {
  redis.disconnect();
});

describe("fundamentals", () => {
  it("sets and gets a value", async () => {
    await fundamentals.set("greeting", "hello");
    const value = await fundamentals.get("greeting");
    expect(value).toBe("hello");
  });

  it("increments a counter", async () => {
    const first = await fundamentals.incr("visits");
    const second = await fundamentals.incr("visits");
    expect(first).toBe(1);
    expect(second).toBe(2);
  });

  it("sets a value with ttl", async () => {
    await fundamentals.setWithTtl("flash", "soon-gone", 10);
    const value = await fundamentals.get("flash");
    const remaining = await fundamentals.ttl("flash");
    expect(value).toBe("soon-gone");
    expect(remaining).toBeGreaterThan(0);
    expect(remaining).toBeLessThanOrEqual(10);
  });

  it("deletes a key", async () => {
    await fundamentals.set("temp", "value");
    await fundamentals.del("temp");
    const value = await fundamentals.get("temp");
    expect(value).toBeNull();
  });
});
