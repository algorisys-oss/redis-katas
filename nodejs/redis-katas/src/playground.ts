import { redis, createClient } from "./redis.js";
import { keyslot } from "./cluster.js";
import { sourceUser } from "./caching.js";

type DemoResult = { command: string; output: string };

export async function runDemo(
  slug: string,
  demoId: string,
): Promise<DemoResult> {
  await prepare();
  return run(slug, demoId);
}

export async function reset(): Promise<DemoResult> {
  await redis.flushdb();
  return { command: "FLUSHDB", output: "Redis playground data cleared." };
}

async function prepare(): Promise<void> {
  await redis.flushdb();
}

function inspect(...values: unknown[]): string {
  return values.map((v) => JSON.stringify(v)).join("\n");
}

async function run(slug: string, demoId: string): Promise<DemoResult> {
  const key = `${slug}/${demoId}`;

  switch (key) {
    // ── fundamentals ──────────────────────────────────────────────
    case "fundamentals/ping": {
      const pong = await redis.ping();
      return { command: "PING", output: inspect(pong) };
    }
    case "fundamentals/set-get": {
      const set = await redis.set("greeting", "hello");
      const get = await redis.get("greeting");
      return {
        command: "SET greeting hello\nGET greeting",
        output: inspect(set, get),
      };
    }
    case "fundamentals/incr": {
      const one = await redis.incr("visits");
      const two = await redis.incr("visits");
      return { command: "INCR visits\nINCR visits", output: inspect(one, two) };
    }
    case "fundamentals/ttl": {
      const set = await redis.set("flash", "soon-gone", "EX", 5);
      const ttl = await redis.ttl("flash");
      return {
        command: "SET flash soon-gone EX 5\nTTL flash",
        output: inspect(set, ttl),
      };
    }

    // ── data structures ───────────────────────────────────────────
    case "data-structures/queue-list": {
      await redis.lpush("jobs", "job-1");
      await redis.lpush("jobs", "job-2");
      const range = await redis.lrange("jobs", 0, -1);
      return {
        command: "LPUSH jobs job-1\nLPUSH jobs job-2\nLRANGE jobs 0 -1",
        output: inspect(range),
      };
    }
    case "data-structures/unique-set": {
      await redis.sadd("tags", "redis", "redis", "elixir");
      const members = (await redis.smembers("tags")).sort();
      return {
        command: "SADD tags redis redis elixir\nSMEMBERS tags",
        output: inspect(members),
      };
    }
    case "data-structures/ranking-zset": {
      await redis.zadd("leaderboard", 10, "alice", 20, "bob");
      const ranked = await redis.zrevrange(
        "leaderboard",
        0,
        -1,
        "WITHSCORES",
      );
      return {
        command:
          "ZADD leaderboard 10 alice 20 bob\nZREVRANGE leaderboard 0 -1 WITHSCORES",
        output: inspect(ranked),
      };
    }

    // ── modeling ──────────────────────────────────────────────────
    case "modeling/session-model": {
      await redis.hset(
        "session:abc",
        "user_id",
        "42",
        "status",
        "active",
      );
      await redis.sadd("user-sessions:42", "session:abc");
      await redis.expire("session:abc", 3600);
      const session = await redis.hgetall("session:abc");
      const index = await redis.smembers("user-sessions:42");
      const ttl = await redis.ttl("session:abc");
      return {
        command:
          "HSET session:abc user_id 42 status active\nSADD user-sessions:42 session:abc\nEXPIRE session:abc 3600",
        output: inspect(session, index, ttl),
      };
    }
    case "modeling/cart-lookup": {
      await redis.hset("cart:42", "sku-1", "2", "sku-9", "1");
      const cart = await redis.hgetall("cart:42");
      return {
        command: "HSET cart:42 sku-1 2 sku-9 1\nHGETALL cart:42",
        output: inspect(cart),
      };
    }

    // ── atomicity and transactions ────────────────────────────────
    case "atomicity-and-transactions/naive-update": {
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
      return {
        command: "naive read-modify-write on inventory:item-1",
        output: [...trace, `final inventory value: ${inspect(finalValue)}`].join(
          "\n",
        ),
      };
    }
    case "atomicity-and-transactions/watch-retry": {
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
          command:
            "WATCH inventory:item-1\nMULTI\nDECR inventory:item-1\nEXEC",
          output: inspect(watchedValue, conflict, "QUEUED", execResult),
        };
      } finally {
        watcher.disconnect();
        contender.disconnect();
      }
    }

    // ── lua and server-side logic ─────────────────────────────────
    case "lua-and-server-side-logic/rate-limiter-script": {
      const script = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
local ttl = redis.call('TTL', KEYS[1])
local allowed = current <= tonumber(ARGV[1])
return {allowed and 1 or 0, current, ttl}
`;
      const results = [];
      for (let i = 0; i < 3; i++) {
        results.push(
          await redis.eval(script, 1, "rate-limit:user-42", "5", "60"),
        );
      }
      return {
        command: "EVAL <rate-limiter-script> 1 rate-limit:user-42 5 60",
        output: inspect(results),
      };
    }
    case "lua-and-server-side-logic/stock-decrement-script": {
      await redis.set("inventory:item-1", "5");

      const script = `
local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
local amount = tonumber(ARGV[1])
if stock < amount then
  return {'error', stock}
end
local remaining = stock - amount
redis.call('SET', KEYS[1], remaining)
return {'ok', remaining}
`;
      const result = await redis.eval(script, 1, "inventory:item-1", "1");
      return {
        command: "EVAL <stock-script> 1 inventory:item-1 1",
        output: inspect(result),
      };
    }

    // ── persistence and durability ────────────────────────────────
    case "persistence-and-durability/inspect-persistence": {
      const appendonly = await redis.config("GET", "appendonly");
      const save = await redis.config("GET", "save");
      return {
        command: "CONFIG GET appendonly\nCONFIG GET save",
        output: inspect(appendonly, save),
      };
    }
    case "persistence-and-durability/save-snapshot": {
      await redis.set("persisted:key", "hello");
      const before = await redis.lastsave();
      const save = await redis.save();
      const afterSave = await redis.lastsave();
      const val = await redis.get("persisted:key");
      return {
        command:
          "SET persisted:key hello\nSAVE\nLASTSAVE\nGET persisted:key",
        output: inspect(before, save, afterSave, val),
      };
    }

    // ── caching patterns ──────────────────────────────────────────
    case "caching-patterns/cache-miss": {
      const cacheKey = "cache:user:42";
      const miss = await redis.get(cacheKey);
      const source = sourceUser(42);
      await redis.set(cacheKey, JSON.stringify(source), "EX", 60);
      const cached = await redis.get(cacheKey);
      return {
        command:
          "GET cache:user:42\nsource_user(42)\nSET cache:user:42 <json> EX 60",
        output: inspect(miss, source, cached),
      };
    }
    case "caching-patterns/cache-hit": {
      const cacheKey = "cache:user:42";
      await redis.set(cacheKey, JSON.stringify(sourceUser(42)), "EX", 60);
      const hit = await redis.get(cacheKey);
      return {
        command: "GET cache:user:42",
        output: inspect(hit),
      };
    }

    // ── pub/sub and streams ───────────────────────────────────────
    case "pub-sub-and-streams/pubsub-event": {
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

        await subscriber.subscribe("feed:updates");
        const published = await redis.publish(
          "feed:updates",
          "score changed",
        );
        const message = await messagePromise;
        return {
          command: 'PUBLISH feed:updates "score changed"',
          output: inspect(published, message),
        };
      } finally {
        subscriber.disconnect();
      }
    }
    case "pub-sub-and-streams/stream-event": {
      const entry = await redis.xadd(
        "events",
        "*",
        "type",
        "score-updated",
        "user",
        "42",
      );
      const stream = await redis.xread(
        "COUNT",
        10,
        "STREAMS",
        "events",
        "0-0",
      );
      return {
        command:
          "XADD events * type score-updated user 42\nXREAD COUNT 10 STREAMS events 0-0",
        output: inspect(entry, stream),
      };
    }

    // ── advanced redis features ───────────────────────────────────
    case "advanced-redis-features/pipeline-commands": {
      const pipe = redis.pipeline();
      pipe.set("a", "1");
      pipe.incr("visits");
      pipe.get("a");
      const results = await pipe.exec();
      return {
        command: "PIPELINE [SET a 1, INCR visits, GET a]",
        output: inspect(results),
      };
    }
    case "advanced-redis-features/hyperloglog": {
      const added = await redis.pfadd("unique-users", "alice", "bob", "alice");
      const count = await redis.pfcount("unique-users");
      return {
        command: "PFADD unique-users alice bob alice\nPFCOUNT unique-users",
        output: inspect(added, count),
      };
    }

    // ── locks and coordination ────────────────────────────────────
    case "locks-and-coordination/acquire-lock": {
      const lock = await redis.set(
        "lock:job-42",
        "token-abc",
        "EX",
        10,
        "NX",
      );
      const lockTtl = await redis.ttl("lock:job-42");
      return {
        command: "SET lock:job-42 token-abc NX EX 10\nTTL lock:job-42",
        output: inspect(lock, lockTtl),
      };
    }
    case "locks-and-coordination/safe-unlock": {
      await redis.set("lock:job-42", "token-abc", "EX", 10, "NX");

      const script = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`;
      const result = await redis.eval(script, 1, "lock:job-42", "token-abc");
      return {
        command: "EVAL <unlock-script> 1 lock:job-42 token-abc",
        output: inspect(result),
      };
    }

    // ── distributed locking ───────────────────────────────────────
    case "distributed-locking/quorum-acquisition": {
      const keys = [
        "node-a:lock:job-42",
        "node-b:lock:job-42",
        "node-c:lock:job-42",
      ];
      const results = await Promise.all(
        keys.map(async (k) => [k, await redis.set(k, "token-abc", "EX", 10, "NX")] as const),
      );
      const quorum = results.filter(([, r]) => r === "OK").length;
      return {
        command: "logical quorum acquisition across three nodes",
        output: inspect({ results, quorum, acquired: quorum >= 2 }),
      };
    }
    case "distributed-locking/partial-failure": {
      await redis.set("node-a:lock:job-42", "token-abc", "EX", 10, "NX");
      await redis.set("node-b:lock:job-42", "token-abc", "EX", 10, "NX");
      await redis.set("node-c:lock:job-42", "other-token", "EX", 10, "NX");
      const cleanup = await Promise.all([
        redis.del("node-a:lock:job-42"),
        redis.del("node-b:lock:job-42"),
      ]);
      const remaining = await redis.get("node-c:lock:job-42");
      return {
        command: "partial acquisition cleanup across logical nodes",
        output: inspect({ cleanup, remaining }),
      };
    }

    // ── reliability under failure ─────────────────────────────────
    case "reliability-under-failure/retry-after-failure": {
      await redis.set("workflow:42:stage", "started");
      const first = await redis.get("workflow:42:stage");
      await redis.set("workflow:42:stage", "retrying");
      const second = await redis.get("workflow:42:stage");
      return {
        command: "workflow stage transition across retry",
        output: inspect(first, second),
      };
    }
    case "reliability-under-failure/idempotency-key": {
      const first = await redis.set(
        "idempotency:req-42",
        "done",
        "EX",
        60,
        "NX",
      );
      const second = await redis.set(
        "idempotency:req-42",
        "done",
        "EX",
        60,
        "NX",
      );
      const stored = await redis.get("idempotency:req-42");
      return {
        command:
          "SET idempotency:req-42 done NX EX 60\nSET idempotency:req-42 done NX EX 60",
        output: inspect(first, second, stored),
      };
    }

    // ── replication, sentinel, and high availability ──────────────
    case "replication-sentinel-and-high-availability/replication-status": {
      const info = await redis.info("replication");
      const roleResult = await redis.role();
      return {
        command: "INFO replication\nROLE",
        output: `${info}\n\n${inspect(roleResult)}`,
      };
    }
    case "replication-sentinel-and-high-availability/sentinel-readiness": {
      let output: string;
      try {
        const result = await redis.call("SENTINEL", "MASTERS");
        output = inspect(result);
      } catch (err) {
        output = `Sentinel not configured in this environment: ${(err as Error).message}`;
      }
      return { command: "SENTINEL MASTERS", output };
    }

    // ── clustering and sharding ───────────────────────────────────
    case "clustering-and-sharding/cluster-capability": {
      let output: string;
      try {
        const result = await redis.cluster("INFO");
        output = inspect(result);
      } catch (err) {
        output = `Cluster mode not enabled in this environment: ${(err as Error).message}`;
      }
      return { command: "CLUSTER INFO", output };
    }
    case "clustering-and-sharding/slot-preview": {
      const slots = {
        "cart:42": keyslot("cart:42"),
        "cart:{42}": keyslot("cart:{42}"),
        "profile:{42}": keyslot("profile:{42}"),
      };
      return {
        command: "local cluster slot preview for selected keys",
        output: inspect(slots),
      };
    }

    // ── performance and observability ─────────────────────────────
    case "performance-and-observability/memory-view": {
      const memory = await redis.info("memory");
      const keyspace = await redis.info("keyspace");
      return {
        command: "INFO memory\nINFO keyspace",
        output: `${memory}\n\n${keyspace}`,
      };
    }
    case "performance-and-observability/slowlog-check": {
      await redis.slowlog("RESET");
      const slowlog = await redis.slowlog("GET", 5);
      return {
        command: "SLOWLOG GET 5",
        output: inspect(slowlog),
      };
    }

    // ── capstone scenarios ────────────────────────────────────────
    case "capstone-scenarios/job-queue-capstone": {
      await redis.lpush("jobs", "job-42");
      const queued = await redis.lrange("jobs", 0, -1);
      const picked = await redis.rpop("jobs");
      const remaining = await redis.lrange("jobs", 0, -1);
      return {
        command: "LPUSH jobs job-42\nRPOP jobs",
        output: inspect(queued, picked, remaining),
      };
    }
    case "capstone-scenarios/cache-consistency-capstone": {
      const user = sourceUser(42);
      await redis.set("cache:user:42", JSON.stringify(user), "EX", 60);
      const before = await redis.get("cache:user:42");
      const updated = { ...user, name: "Redis Learner" };
      await redis.del("cache:user:42");
      const miss = await redis.get("cache:user:42");
      await redis.set("cache:user:42", JSON.stringify(updated), "EX", 60);
      const afterWrite = await redis.get("cache:user:42");
      return {
        command: "cache invalidate and repopulate flow",
        output: inspect(before, miss, afterWrite),
      };
    }

    // ── real-world patterns ─────────────────────────────────────
    case "real-world-patterns/login-tracker": {
      const loginScript = `
local fails = redis.call('INCR', KEYS[1])
if fails == 1 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
if fails >= tonumber(ARGV[1]) then redis.call('SET', KEYS[2], '1', 'EX', ARGV[3]) end
local locked = redis.call('EXISTS', KEYS[2])
return {fails, locked}
`;
      const results = [];
      for (let i = 0; i < 5; i++) {
        results.push(
          await redis.eval(
            loginScript, 2,
            "login-fail:user-42", "account-locked:user-42",
            "5", "600", "900",
          ),
        );
      }
      const locked = await redis.exists("account-locked:user-42");
      await redis.del("login-fail:user-42", "account-locked:user-42");
      return {
        command: "login attempt tracker (5 failures)",
        output: inspect(results, locked),
      };
    }
    case "real-world-patterns/sliding-rate-limiter": {
      const rateScript = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local request_id = ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then return {0, count} end
redis.call('ZADD', key, now, request_id)
redis.call('EXPIRE', key, math.ceil(window / 1000))
return {1, count + 1}
`;
      const now = Date.now();
      const results = [];
      for (let i = 1; i <= 3; i++) {
        results.push(
          await redis.eval(rateScript, 1, "rate:api:user-42", String(now + i), "60000", "100", `req-${i}`),
        );
      }
      return {
        command: "sliding window rate limiter (3 requests)",
        output: inspect(results),
      };
    }
    case "real-world-patterns/counters-dashboard": {
      for (let i = 0; i < 3; i++) await redis.incr("pageview:home:2024-01-15");
      await redis.pfadd("uv:home:2024-01-15", "user-1", "user-2", "user-3", "user-1");
      await redis.setbit("online:min-1", 42, 1);
      await redis.setbit("online:min-1", 99, 1);
      const pipe = redis.pipeline();
      pipe.get("pageview:home:2024-01-15");
      pipe.pfcount("uv:home:2024-01-15");
      pipe.bitcount("online:min-1");
      const results = await pipe.exec();
      return {
        command: "counters dashboard (views, unique, active)",
        output: inspect(results!.map((r) => r[1])),
      };
    }
    case "real-world-patterns/feature-flags": {
      await redis.set("feature:dark-mode:enabled", "1");
      await redis.sadd("feature:dark-mode:users", "user-42");
      const enabled = await redis.get("feature:dark-mode:enabled");
      const member = await redis.sismember("feature:dark-mode:users", "user-42");
      await redis.set("feature:dark-mode:enabled", "0");
      const killed = await redis.get("feature:dark-mode:enabled");
      return {
        command: "feature flags (enable, check, kill)",
        output: inspect(enabled, member, killed),
      };
    }
    case "real-world-patterns/autocomplete": {
      await redis.zadd("autocomplete:search", 0, "redis", 0, "redlock", 0, "react", 0, "remix", 0, "rust");
      const red = await redis.call("ZRANGEBYLEX", "autocomplete:search", "[red", "[red\xff", "LIMIT", "0", "10");
      const re = await redis.call("ZRANGEBYLEX", "autocomplete:search", "[re", "[re\xff", "LIMIT", "0", "10");
      return {
        command: "autocomplete (prefix search)",
        output: inspect(red, re),
      };
    }

    // ── security and ACLs ──────────────────────────────────────
    case "security-and-acls/acl-list": {
      let output: string;
      try {
        const acl = await redis.call("ACL", "LIST");
        output = inspect(acl);
      } catch (err) {
        output = `Error: ${(err as Error).message}`;
      }
      return { command: "ACL LIST", output };
    }
    case "security-and-acls/protected-mode": {
      const pm = await redis.config("GET", "protected-mode");
      return { command: "CONFIG GET protected-mode", output: inspect(pm) };
    }

    // ── client-side caching ──────────────────────────────────
    case "client-side-caching/tracking-info": {
      let output: string;
      try {
        const info = await redis.call("CLIENT", "TRACKINGINFO");
        output = inspect(info);
      } catch (err) {
        output = `Not available: ${(err as Error).message}`;
      }
      return { command: "CLIENT TRACKINGINFO", output };
    }
    case "client-side-caching/client-id": {
      const cid = await redis.call("CLIENT", "ID");
      return { command: "CLIENT ID", output: inspect(cid) };
    }

    default:
      throw new Error("playground demo not found");
  }
}
