# Exercise 15: Performance and Observability

## Objective

Measure Redis behavior and learn how to reason about performance problems.

## Prerequisites

- you understand the data structures and workloads from earlier katas
- you can generate some repeatable traffic

## Technical explanation

This kata covers:

- **memory usage** — `INFO memory` shows used memory, peak memory, fragmentation ratio, and allocator stats
- **eviction policies** — when `maxmemory` is reached, Redis evicts keys based on the configured policy (`allkeys-lru`, `volatile-lru`, `noeviction`, etc.)
- **hot keys** — a single frequently accessed key can dominate CPU time and become a bottleneck
- **latency sources** — network round-trips, large key operations, persistence forks, and blocked clients
- **`INFO`** — the most important diagnostic command; sections include `memory`, `keyspace`, `stats`, `clients`, and `replication`
- **`SLOWLOG`** — records commands that exceeded a configurable time threshold

## Live coding

The `RedisKatas.Observability` module provides inspection commands. Use the live playground demos:

1. **Memory view** — run `INFO memory` and `INFO keyspace` to see baseline resource usage
2. **Slowlog check** — reset and read the slowlog to identify slow operations

Available operations in `iex`:

```elixir
RedisKatas.Observability.memory_info()
RedisKatas.Observability.recent_slowlog(5)
```

## Validation

- the workload is measurable through `INFO` output
- at least one bottleneck or metric is explained clearly
- before-and-after observations are captured in notes

## Failure modes and tradeoffs

- optimization without measurement is misleading
- a hot key can dominate an otherwise healthy system
- memory tuning decisions affect eviction and latency
- `SLOWLOG` only captures server-side time, not network latency

## Stretch goal

Record a small benchmark table as part of the kata output comparing pipelined vs non-pipelined workloads.
