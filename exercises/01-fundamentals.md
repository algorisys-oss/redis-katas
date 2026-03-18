# Exercise 01: Redis Fundamentals

## Objective

Learn how Redis behaves as an in-memory key-value store and connect to it from Elixir.

## Technical explanation

This exercise introduces:

- Redis strings and the key-value model
- key creation, lookup, and deletion with `SET`, `GET`, `DEL`, `EXISTS`
- batch operations with `MSET` and `MGET`
- inspecting key types with `TYPE`
- counters with `INCR` and `DECR`
- expiration with `EXPIRE`, `SET ... EX`, and `TTL`
- safe key discovery with `SCAN` instead of `KEYS`
- the difference between data that persists in memory and data that disappears after TTL expiry

## Getting started with redis-cli

Before writing Elixir code, explore Redis directly through the CLI:

```bash
docker compose up -d redis
docker exec -it redis-katas-redis-1 redis-cli
```

Try these commands in the CLI first to build intuition:

```
PING
SET greeting hello
GET greeting
EXISTS greeting
TYPE greeting
MSET a 1 b 2 c 3
MGET a b c
INCR visits
INCR visits
SET flash soon-gone EX 5
TTL flash
DEL greeting
SCAN 0 COUNT 10
```

## Live coding

The Elixir backend provides a `RedisKatas.Fundamentals` module that wraps these operations. Run the live playground demos to see each operation executed through the backend.

Available operations:

1. `RedisKatas.Fundamentals.set(key, value)` and `get(key)` for basic reads and writes
2. `RedisKatas.Fundamentals.incr(key)` for atomic counters
3. `RedisKatas.Fundamentals.set_with_ttl(key, value, ttl_seconds)` and `ttl(key)` for expiring keys
4. `RedisKatas.Fundamentals.delete(key)` for cleanup

Use the live playground panel to run each demo against the running Elixir backend and observe the results in the console.

## Suggested commands

From the repository root:

```bash
docker compose up -d redis
```

From the Elixir app:

```bash
cd elixir/redis-katas
mix deps.get
iex -S mix
```

Then try:

```elixir
RedisKatas.ping()
RedisKatas.Fundamentals.set("greeting", "hello")
RedisKatas.Fundamentals.get("greeting")
RedisKatas.Fundamentals.incr("visits")
RedisKatas.Fundamentals.set_with_ttl("flash", "soon-gone", 5)
RedisKatas.Fundamentals.ttl("flash")
RedisKatas.Fundamentals.delete("greeting")
```

## Validation

- `PING` returns `PONG`
- keys can be written and read
- counters increase predictably
- expiring keys disappear after the configured TTL
- `DEL` removes a key and `EXISTS` reflects that

## Failure modes and tradeoffs

- `KEYS *` scans every key and blocks Redis in production; always prefer `SCAN`
- TTL precision is in seconds by default; use `PEXPIRE` for millisecond precision
- `INCR` on a non-numeric string returns an error, not a crash

## Stretch goal

Explore `MSET` and `MGET` for batch writes and reads and observe how they reduce round-trips compared to individual `SET`/`GET` calls.
