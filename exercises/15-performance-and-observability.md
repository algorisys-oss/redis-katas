# Exercise 15: Performance and Observability

[← Clustering and Sharding](14-clustering-and-sharding.md) | [Next: Capstone Scenarios →](16-capstone-scenarios.md)

## Objective

Measure Redis behavior and learn how to reason about performance problems.

## Prerequisites

- you understand the data structures and workloads from earlier katas
- you can generate some repeatable traffic

## Technical explanation

This kata covers:

### INFO command

The most important diagnostic command. Key sections:

- `INFO memory` — `used_memory`, `used_memory_peak`, `mem_fragmentation_ratio`, `maxmemory`, `maxmemory_policy`
- `INFO keyspace` — number of keys and expires per database (e.g., `db0:keys=42,expires=3,avg_ttl=3600000`)
- `INFO stats` — `total_commands_processed`, `instantaneous_ops_per_sec`, `keyspace_hits`, `keyspace_misses`, `expired_keys`, `evicted_keys`
- `INFO clients` — `connected_clients`, `blocked_clients`, `maxclients`
- `INFO replication` — role, connected replicas, replication offset

Use `INFO all` for everything or `INFO section` for a specific section.

### Eviction policies

When `maxmemory` is reached, Redis evicts keys based on the configured policy:

| Policy | Behavior |
|--------|----------|
| `noeviction` | Return errors on writes (default) |
| `allkeys-lru` | Evict least recently used keys from all keys |
| `volatile-lru` | Evict LRU keys from keys with an expiration set |
| `allkeys-lfu` | Evict least frequently used keys from all keys |
| `volatile-lfu` | Evict LFU keys from keys with an expiration set |
| `allkeys-random` | Evict random keys |
| `volatile-random` | Evict random keys with an expiration set |
| `volatile-ttl` | Evict keys with the shortest TTL |

Check and set: `CONFIG GET maxmemory-policy` / `CONFIG SET maxmemory-policy allkeys-lru`

### SLOWLOG

Records commands that exceeded a configurable time threshold:

- `SLOWLOG GET [count]` — return the last `count` slow operations, each with: ID, timestamp, execution time (microseconds), command, and client info
- `SLOWLOG RESET` — clear the slowlog
- `SLOWLOG LEN` — return the number of entries in the slowlog
- `CONFIG GET slowlog-log-slower-than` — threshold in microseconds (default 10000 = 10ms)
- `CONFIG SET slowlog-log-slower-than 5000` — lower the threshold to catch more commands

### Additional diagnostic commands

- `MEMORY USAGE key [SAMPLES count]` — return the memory in bytes used by a specific key
- `OBJECT ENCODING key` — show the internal encoding Redis uses for a key (e.g., `ziplist`, `hashtable`, `skiplist`, `embstr`, `int`)
- `OBJECT FREQ key` — access frequency counter (requires LFU eviction policy)
- `CLIENT LIST` — list all connected clients with their address, age, idle time, and flags
- `MONITOR` — stream every command received by Redis in real-time (expensive; use briefly for debugging only)
- `DEBUG SLEEP seconds` — artificially block Redis to test slowlog capture (development only)
- `LATENCY LATEST` — show the latest latency events (requires `latency-monitor-threshold` > 0)
- `DBSIZE` — return the total number of keys

### Hot keys

A single frequently accessed key can dominate CPU time. Detect with:

- `redis-cli --hotkeys` (requires LFU policy)
- `OBJECT FREQ key` to check individual keys
- High `keyspace_hits` relative to `keyspace_misses` in `INFO stats`

## Live coding

Both backends include an observability module with inspection commands. Use the live playground demos:

1. **Memory view** — run `INFO memory` and `INFO keyspace` to see baseline resource usage
2. **Slowlog check** — reset and read the slowlog to identify slow operations

### Elixir

```elixir
RedisKatas.Observability.memory_info()
# => {:ok, %{memory: "# Memory\nused_memory:...", keyspace: "# Keyspace\ndb0:..."}}

RedisKatas.Observability.recent_slowlog(5)
# => {:ok, [...entries...]}
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as observability from "./src/observability.js";
await observability.memoryInfo();
// => "# Memory\nused_memory:..."

await observability.keyspaceInfo();
// => "# Keyspace\ndb0:..."

await observability.slowlogGet(5);
// => [...entries...]
```

## Validation

- the workload is measurable through `INFO` output
- at least one bottleneck or metric is explained clearly
- before-and-after observations are captured in notes

## Failure modes and tradeoffs

- optimization without measurement is misleading; always baseline with `INFO` before making changes
- a hot key can dominate an otherwise healthy system; consider splitting data across multiple keys
- memory tuning decisions affect eviction and latency; `noeviction` is safe but can cause write failures
- `SLOWLOG` only captures server-side execution time, not network latency or client-side overhead
- `MONITOR` captures all traffic and can itself degrade performance; never leave it running

## Stretch goal

Record a small benchmark table as part of the kata output comparing pipelined vs non-pipelined workloads using your language's timing utilities (`:timer.tc/1` in Elixir, `performance.now()` in Node.js).

---

[← Clustering and Sharding](14-clustering-and-sharding.md) | [Next: Capstone Scenarios →](16-capstone-scenarios.md)
