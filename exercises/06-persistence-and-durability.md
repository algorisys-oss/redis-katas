# Exercise 06: Persistence and Durability

## Objective

Learn what survives a restart in Redis and what configuration choices change that behavior.

## Prerequisites

- Redis is running in Docker
- you can inspect the Redis configuration

## Technical explanation

This kata covers:

- the difference between in-memory behavior and persisted state
- **RDB snapshots** — point-in-time dumps triggered by `SAVE` (blocking) or `BGSAVE` (background fork)
- **AOF (Append Only File)** — logs every write operation; controlled by `appendfsync` which can be `always` (safest, slowest), `everysec` (default, good balance), or `no` (OS decides)
- **RDB+AOF hybrid mode** (Redis 4+) — uses RDB for the base snapshot and AOF for the delta, combining fast restarts with better durability
- `BGREWRITEAOF` — rewrites the AOF to compact it without blocking clients
- what guarantees Redis does and does not make about data loss windows

## Live coding

The `RedisKatas.Persistence` module provides inspection and snapshot operations. Use the live playground demos:

1. **Inspect persistence** — read `appendonly` and `save` configuration from the running Redis instance
2. **Save snapshot** — write data, trigger a `SAVE`, compare `LASTSAVE` timestamps, and confirm the key persisted

Available operations in `iex`:

```elixir
RedisKatas.Persistence.config()
RedisKatas.Persistence.save_snapshot("test:key", "hello")
```

## Validation

- the persistence mode is visible from commands or configuration
- restart behavior is recorded clearly
- the exercise explains why the observed result happened

## Failure modes and tradeoffs

- stronger durability often costs more write overhead (`appendfsync always` forces an fsync on every write)
- RDB snapshots may lose all writes since the last snapshot
- `SAVE` blocks the server; always prefer `BGSAVE` in production
- not every tutorial environment matches production persistence settings
- hybrid mode (RDB+AOF) is the recommended default for Redis 4+

## Stretch goal

Run the same data flow under different Redis persistence options and compare outcomes.
