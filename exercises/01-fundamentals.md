# Exercise 01: Redis Fundamentals

## Objective

Learn how Redis behaves as an in-memory key-value store and connect to it from Elixir.

## Technical explanation

This exercise introduces:

- Redis strings
- key creation and lookup
- counters with `INCR`
- expiration with `EXPIRE` and `SET ... EX`
- the difference between data that persists in memory and data that disappears after TTL expiry

## Live coding

Build a small Elixir module that:

1. writes a key
2. reads it back
3. increments a counter
4. stores a value with a TTL
5. confirms the expiration behavior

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
Redix.command(RedisKatas.Redis, ["SET", "greeting", "hello"])
Redix.command(RedisKatas.Redis, ["GET", "greeting"])
Redix.command(RedisKatas.Redis, ["INCR", "visits"])
Redix.command(RedisKatas.Redis, ["SET", "flash", "soon-gone", "EX", "5"])
```

## Validation

- `PING` returns `PONG`
- keys can be written and read
- counters increase predictably
- expiring keys disappear after the configured TTL

## Stretch goal

Wrap the raw `Redix.command/2` calls in a small `RedisKatas.Fundamentals` module and add tests for each operation.
