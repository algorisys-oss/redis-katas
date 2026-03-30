import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { redis, createClient } from "../src/redis.js";
import * as atomicity from "../src/atomicity.js";
import * as lua from "../src/lua.js";
import * as persistence from "../src/persistence.js";
import * as caching from "../src/caching.js";
import * as messaging from "../src/messaging.js";
import * as advanced from "../src/advanced.js";
import * as lock from "../src/lock.js";
import * as distributedLock from "../src/distributed-lock.js";
import * as reliability from "../src/reliability.js";
import * as ha from "../src/high-availability.js";
import * as cluster from "../src/cluster.js";
import * as observability from "../src/observability.js";

beforeEach(async () => {
  await redis.flushdb();
});

afterAll(() => {
  redis.disconnect();
});

describe("atomicity", () => {
  it("demonstrates a race condition", async () => {
    const { trace, finalValue } = await atomicity.naiveRaceCondition();
    expect(trace).toHaveLength(2);
    expect(finalValue).toBeDefined();
  });

  it("demonstrates watch conflict", async () => {
    const { watchedValue, execResult } = await atomicity.watchConflict();
    expect(watchedValue).toBe("2");
    expect(execResult).toBeNull();
  });
});

describe("lua", () => {
  it("runs a rate limiter script", async () => {
    const [allowed, count, ttl] = await lua.rateLimiter(
      "rate-limit:test",
      5,
      60,
    );
    expect(allowed).toBe(1);
    expect(count).toBe(1);
    expect(ttl).toBeGreaterThan(0);
  });

  it("runs a stock decrement script", async () => {
    await redis.set("inventory:item-1", "5");
    const [status, remaining] = await lua.stockDecrement(
      "inventory:item-1",
      1,
    );
    expect(status).toBe("ok");
    expect(remaining).toBe(4);
  });
});

describe("persistence", () => {
  it("inspects persistence configuration", async () => {
    const config = await persistence.inspectPersistence();
    expect(config.appendonly).toBeDefined();
    expect(config.save).toBeDefined();
  });
});

describe("caching", () => {
  it("provides a source user", () => {
    const user = caching.sourceUser(42);
    expect(user.name).toBe("Rajesh");
  });

  it("handles cache miss and hit", async () => {
    const miss = await caching.cacheGet("cache:user:42");
    expect(miss).toBeNull();
    await caching.cacheSet(
      "cache:user:42",
      JSON.stringify(caching.sourceUser(42)),
      60,
    );
    const hit = await caching.cacheGet("cache:user:42");
    expect(hit).not.toBeNull();
  });
});

describe("messaging", () => {
  it("publishes and receives via pub/sub", async () => {
    const { published, received } = await messaging.subscribeAndReceive(
      "test:channel",
      "hello",
    );
    expect(published).toBe(1);
    expect(received).toBe("hello");
  });

  it("adds and reads from a stream", async () => {
    const id = await messaging.streamAdd("events", {
      type: "test",
      user: "42",
    });
    expect(id).toBeTruthy();
    const data = await messaging.streamRead("events");
    expect(data).not.toBeNull();
  });
});

describe("advanced", () => {
  it("executes a pipeline", async () => {
    const results = await advanced.pipeline([
      ["SET", "a", "1"],
      ["INCR", "visits"],
      ["GET", "a"],
    ]);
    expect(results).toHaveLength(3);
    expect(results[2]![1]).toBe("1");
  });

  it("uses hyperloglog for unique counts", async () => {
    await advanced.hyperLogLogAdd("hll", "alice", "bob", "alice");
    const count = await advanced.hyperLogLogCount("hll");
    expect(count).toBe(2);
  });
});

describe("lock", () => {
  it("acquires and releases a lock", async () => {
    const acquired = await lock.acquire("lock:test", "token-1", 10);
    expect(acquired).toBe(true);

    const duplicate = await lock.acquire("lock:test", "token-2", 10);
    expect(duplicate).toBe(false);

    const released = await lock.release("lock:test", "token-1");
    expect(released).toBe(true);
  });

  it("prevents releasing with wrong token", async () => {
    await lock.acquire("lock:test", "token-1", 10);
    const released = await lock.release("lock:test", "wrong-token");
    expect(released).toBe(false);
  });
});

describe("distributed lock", () => {
  it("acquires a quorum", async () => {
    const nodes = ["node-a", "node-b", "node-c"];
    const result = await distributedLock.acquireQuorum(
      "lock:test",
      "token-1",
      10,
      nodes,
    );
    expect(result.acquired).toBe(true);
    expect(result.quorum).toBe(3);
  });
});

describe("reliability", () => {
  it("tracks workflow stages", async () => {
    await reliability.setStage("42", "started");
    expect(await reliability.getStage("42")).toBe("started");
    await reliability.setStage("42", "retrying");
    expect(await reliability.getStage("42")).toBe("retrying");
  });

  it("claims idempotency keys", async () => {
    const first = await reliability.claimIdempotency("req-42", 60);
    const second = await reliability.claimIdempotency("req-42", 60);
    expect(first).toBe(true);
    expect(second).toBe(false);
  });
});

describe("high availability", () => {
  it("reads replication info", async () => {
    const info = await ha.replicationInfo();
    expect(info).toContain("role:");
  });

  it("reads role", async () => {
    const role = await ha.role();
    expect(role[0]).toBe("master");
  });
});

describe("cluster", () => {
  it("computes consistent keyslots", () => {
    const s1 = cluster.keyslot("cart:{42}");
    const s2 = cluster.keyslot("profile:{42}");
    expect(s1).toBe(s2);
    expect(s1).toBeGreaterThanOrEqual(0);
    expect(s1).toBeLessThan(16_384);
  });
});

describe("observability", () => {
  it("reads memory info", async () => {
    const info = await observability.memoryInfo();
    expect(info).toContain("used_memory");
  });

  it("reads slowlog", async () => {
    await observability.slowlogReset();
    const log = await observability.slowlogGet(5);
    expect(log).toBeDefined();
  });
});
