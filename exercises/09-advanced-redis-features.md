# Exercise 09: Advanced Redis Features

## Objective

Explore features that unlock performance or specialized use cases.

## Prerequisites

- you understand the core Redis data structures
- you are comfortable reading command documentation

## Technical explanation

This kata covers:

- **pipelines** for reducing round-trips — this is not an optimization trick but a production essential; any code making multiple Redis calls in sequence should pipeline them
- **HyperLogLog** for approximate cardinality — count unique items using constant memory (~12 KB regardless of set size)
- **bitmaps and bitfields** for dense state tracking — represent flags, presence, or daily activity in compact bit arrays
- **geospatial commands** (`GEOADD`, `GEODIST`, `GEOSEARCH`) for location-aware queries
- choosing exact versus approximate techniques based on accuracy requirements

## Live coding

The `RedisKatas.Advanced` module provides focused examples. Use the live playground demos:

1. **Pipeline commands** — batch `SET`, `INCR`, and `GET` into a single round-trip using `Redix.pipeline!/2`
2. **HyperLogLog** — estimate unique visitors with `PFADD`/`PFCOUNT`

Available operations in `iex`:

```elixir
RedisKatas.Advanced.pipeline_basics()
RedisKatas.Advanced.estimate_unique_users(["alice", "bob", "alice"])
RedisKatas.Advanced.set_bitmap_flag("daily:2024-01-15", 42)
RedisKatas.Advanced.bitmap_flag("daily:2024-01-15", 42)
```

### A note on pipelines

Pipelines should be used early and often. They are not an advanced optimization — they are the default way to talk to Redis when issuing more than one command. A pipeline sends all commands at once and reads all replies together, eliminating per-command network latency. Use `Redix.pipeline!/2` in Elixir.

## Validation

- each feature has a concrete example
- results match the expected command behavior
- the tradeoffs are documented in the kata notes

## Failure modes and tradeoffs

- HyperLogLog has a standard error of ~0.81%; do not use it when exact counts matter
- bitmaps are compact but can be harder to debug than sets
- pipelines improve latency but do not make individual commands atomic; use `MULTI`/`EXEC` or Lua for atomicity
- geospatial indexes use sorted sets internally, so all sorted set limitations apply

## Stretch goal

Measure the difference between pipelined and non-pipelined command execution using `:timer.tc/1`.
