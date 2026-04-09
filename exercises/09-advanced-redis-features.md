# Exercise 09: Advanced Redis Features

[← Pub/Sub and Streams](08-pub-sub-and-streams.md) | [Next: Locks and Coordination →](10-locks-and-coordination.md)

## Objective

Explore features that unlock performance or specialized use cases.

## Prerequisites

- you understand the core Redis data structures
- you are comfortable reading command documentation

## Technical explanation

### Pipelines

Pipelines are not an advanced optimization — they are the default way to talk to Redis when issuing more than one command. A pipeline sends all commands at once and reads all replies together, eliminating per-command network latency.

In Elixir, use `Redix.pipeline!/2`. In Node.js, use `redis.pipeline()` from ioredis:

```elixir
Redix.pipeline!(conn, [
  ["SET", "a", "1"],
  ["INCR", "visits"],
  ["GET", "a"]
])
# => ["OK", 1, "1"]
```

```ts
const pipe = redis.pipeline();
pipe.set("a", "1");
pipe.incr("visits");
pipe.get("a");
const results = await pipe.exec();
// => [[null, "OK"], [null, 1], [null, "1"]]
```

Pipelines do not make commands atomic. They just batch the network I/O. For atomicity, use `MULTI`/`EXEC` or Lua.

### HyperLogLog

Approximate cardinality estimation using constant memory (~12 KB regardless of set size):

- `PFADD key element [element ...]` — add elements to the HyperLogLog
- `PFCOUNT key [key ...]` — return the approximate number of unique elements (standard error ~0.81%)
- `PFMERGE destkey sourcekey [sourcekey ...]` — merge multiple HyperLogLogs into one (useful for combining hourly counts into daily)

Use HyperLogLog when you need to count unique items (visitors, events, IPs) and an exact count is not required.

### Bitmaps

Bit arrays stored as strings, allowing per-bit operations:

- `SETBIT key offset value` — set the bit at `offset` to `0` or `1`
- `GETBIT key offset` — return the bit value at `offset`
- `BITCOUNT key [start end]` — count the number of set bits (1s) in a range
- `BITOP operation destkey key [key ...]` — perform bitwise `AND`, `OR`, `XOR`, or `NOT` across multiple keys
- `BITFIELD key [GET type offset] [SET type offset value] [INCRBY type offset increment]` — treat the string as an array of typed integers

Common use case: track daily active users where the bit offset is the user ID. `BITCOUNT daily:2024-01-15` tells you how many users were active. `BITOP AND weekly mon tue wed thu fri` gives you users active every day.

### Geospatial commands

Location-aware queries backed by sorted sets internally:

- `GEOADD key longitude latitude member [longitude latitude member ...]` — add locations
- `GEODIST key member1 member2 [unit]` — calculate distance between two members (units: `m`, `km`, `mi`, `ft`)
- `GEOSEARCH key FROMMEMBER member|FROMLONLAT lon lat BYRADIUS radius unit|BYBOX width height unit [COUNT n] [ASC|DESC]` — find members within a radius or bounding box
- `GEOPOS key member [member ...]` — return the longitude/latitude of members
- `GEOHASH key member [member ...]` — return the Geohash string for members

Note: geospatial indexes use sorted sets internally, so all sorted set commands (`ZRANGE`, `ZREM`, `ZCARD`) also work on geo keys.

## Live coding

Both backends include an advanced module with focused examples. Use the live playground demos:

1. **Pipeline commands** — batch `SET`, `INCR`, and `GET` into a single round-trip
2. **HyperLogLog** — estimate unique visitors with `PFADD`/`PFCOUNT`

### Elixir

```elixir
RedisKatas.Advanced.pipeline_basics()
# => {:ok, ["OK", 1, "1"]}

RedisKatas.Advanced.estimate_unique_users(["alice", "bob", "alice"])
# => {:ok, 2}

RedisKatas.Advanced.set_bitmap_flag("daily:2024-01-15", 42)
# => {:ok, 0}  (previous bit value)

RedisKatas.Advanced.bitmap_flag("daily:2024-01-15", 42)
# => {:ok, 1}
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as advanced from "./src/advanced.js";
await advanced.pipeline([["SET", "a", "1"], ["INCR", "visits"], ["GET", "a"]]);
// => [[null, "OK"], [null, 1], [null, "1"]]

await advanced.hyperLogLogAdd("unique-users", "alice", "bob", "alice");
await advanced.hyperLogLogCount("unique-users");
// => 2

await advanced.setBit("daily:2024-01-15", 42, 1);
// => 0  (previous bit value)

await advanced.getBit("daily:2024-01-15", 42);
// => 1
```

### Python

```python
from src import advanced

advanced.pipeline([["SET", "a", "1"], ["INCR", "visits"], ["GET", "a"]])
# => [True, 1, '1']

advanced.hyperloglog_add("unique-users", "alice", "bob", "alice")
advanced.hyperloglog_count("unique-users")
# => 2

advanced.set_bit("daily:2024-01-15", 42, 1)
# => 0
advanced.get_bit("daily:2024-01-15", 42)
# => 1
```

## Validation

- pipeline returns all results in a single array
- HyperLogLog count approximates the true unique count
- bitmap flags can be set and read for specific offsets
- the tradeoffs are documented in the kata notes

## Failure modes and tradeoffs

- HyperLogLog has a standard error of ~0.81%; do not use it when exact counts matter
- bitmaps are compact for dense IDs but waste space for sparse, high-value offsets (user ID 1,000,000 allocates ~122 KB)
- `BITCOUNT` on large keys is O(N) and can be slow
- pipelines improve latency but do not make individual commands atomic
- geospatial queries are limited to the Earth's surface; precision degrades near the poles

## Stretch goal

Measure the difference between pipelined and non-pipelined command execution using your language's timing utilities (`:timer.tc/1` in Elixir, `performance.now()` in Node.js).

---

[← Pub/Sub and Streams](08-pub-sub-and-streams.md) | [Next: Locks and Coordination →](10-locks-and-coordination.md)
