# Exercise 01: Redis Fundamentals

[Next: Data Structures →](02-data-structures.md)

## Objective

Learn how Redis behaves as an in-memory key-value store and connect to it from application code.

## What is Redis?

Redis is an in-memory data store that keeps all data in RAM for fast access. Unlike a traditional database that reads from disk, Redis serves requests in microseconds. It supports multiple data types beyond simple strings — lists, sets, sorted sets, hashes, streams, and more — making it useful for caching, queues, counters, real-time leaderboards, and coordination between services.

Redis is single-threaded: it processes one command at a time, which makes individual commands atomic by default. This simplicity is a feature, not a limitation — it eliminates most concurrency bugs at the data layer.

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

Before writing application code, explore Redis directly through the CLI:

```bash
docker compose up -d redis
docker exec -it redis-katas-redis redis-cli
```

> **Tip:** the container name is set explicitly in [docker-compose.yml](../docker-compose.yml) (`container_name: redis-katas-redis`), so Docker does **not** append a `-1` suffix. If you ever forget the name, run `docker compose ps` to see what's running.

Try these commands in the CLI first to build intuition. If your database is empty, the `SCAN` call will return `1) "0"` and an empty list — that's normal; `0` is the "iteration complete" cursor. Run a few `SET` commands first so there is something to find.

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

Both backends provide a fundamentals module that wraps these operations. Run the live playground demos to see each operation executed through the backend.

Available operations:

1. `set(key, value)` and `get(key)` for basic reads and writes
2. `incr(key)` for atomic counters
3. `setWithTtl(key, value, ttlSeconds)` / `set_with_ttl(key, value, ttl_seconds)` and `ttl(key)` for expiring keys
4. `del(key)` / `delete(key)` for cleanup

Use the live playground panel to run each demo against either backend and observe the results in the console.

## Suggested commands

From the repository root:

```bash
docker compose up -d redis
```

### Elixir

```bash
cd elixir/redis-katas
mix deps.get
iex -S mix
```

```elixir
RedisKatas.ping()
RedisKatas.Fundamentals.set("greeting", "hello")
RedisKatas.Fundamentals.get("greeting")
RedisKatas.Fundamentals.incr("visits")
RedisKatas.Fundamentals.set_with_ttl("flash", "soon-gone", 5)
RedisKatas.Fundamentals.ttl("flash")
RedisKatas.Fundamentals.delete("greeting")
```

### Node.js

```bash
cd nodejs/redis-katas
npm install
```

Start a REPL to try the modules interactively:

```bash
node --import tsx --input-type=module
```

Then paste:

```ts
import * as fundamentals from "./src/fundamentals.js";
await fundamentals.set("greeting", "hello");
await fundamentals.get("greeting");
await fundamentals.incr("visits");
await fundamentals.setWithTtl("flash", "soon-gone", 5);
await fundamentals.ttl("flash");
await fundamentals.del("greeting");
```

To start the HTTP server for the playground frontend instead:

```bash
npm run dev
```

### Python

```bash
cd python/redis-katas
source .venv/bin/activate
python
```

Then paste:

```python
from src import fundamentals

fundamentals.set("greeting", "hello")
fundamentals.get("greeting")
fundamentals.incr("visits")
fundamentals.set_with_ttl("flash", "soon-gone", 5)
fundamentals.ttl("flash")
fundamentals.delete("greeting")
```

To start the HTTP server for the playground frontend instead:

```bash
python -m src.main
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

---

[Next: Data Structures →](02-data-structures.md)
