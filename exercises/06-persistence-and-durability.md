# Exercise 06: Persistence and Durability

[← Lua and Server-Side Logic](05-lua-and-server-side-logic.md) | [Next: Caching Patterns →](07-caching-patterns.md)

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

### Persistence commands

- `SAVE` — synchronous RDB snapshot; blocks all clients until complete
- `BGSAVE` — background RDB snapshot using a forked child process; non-blocking
- `LASTSAVE` — returns the Unix timestamp of the last successful save
- `BGREWRITEAOF` — triggers a background AOF rewrite to compact the file
- `CONFIG GET appendonly` — check if AOF is enabled (`yes` or `no`)
- `CONFIG GET save` — check the RDB save policy (e.g., `3600 1 300 100 60 10000` means save after 3600s if 1 key changed, after 300s if 100 keys changed, etc.)
- `CONFIG SET appendonly yes` — enable AOF at runtime without restart
- `CONFIG SET save ""` — disable RDB saves at runtime
- `DBSIZE` — return the number of keys in the current database

### appendfsync modes

| Mode | Behavior | Data loss window |
|------|----------|------------------|
| `always` | fsync on every write | Minimal (only in-flight commands) |
| `everysec` | fsync once per second | Up to 1 second of writes |
| `no` | OS decides when to flush | Depends on OS, typically 30 seconds |

## Live coding

Both backends include a persistence module with inspection and snapshot operations. Use the live playground demos:

1. **Inspect persistence** — read `appendonly` and `save` configuration from the running Redis instance
2. **Save snapshot** — write data, trigger a `SAVE`, compare `LASTSAVE` timestamps, and confirm the key persisted

> **Note:** the project's [docker-compose.yml](../docker-compose.yml) starts Redis with `--appendonly yes`, so AOF is already enabled in this environment. The example outputs below reflect that. If you are running a vanilla Redis elsewhere, expect `appendonly: "no"` instead.

### Elixir

```elixir
RedisKatas.Persistence.config()
# => {:ok, %{appendonly: "yes", save: "3600 1 300 100 60 10000"}}

RedisKatas.Persistence.save_snapshot("test:key", "hello")
# => {:ok, %{before: 1710..., after: 1710..., value: "hello"}}
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as persistence from "./src/persistence.js";
await persistence.inspectPersistence();
// => { appendonly: ["appendonly", "yes"], save: ["save", "3600 1 300 100 60 10000"] }

await persistence.saveSnapshot();
// => { before: 1710..., saveResult: "OK", after: 1710... }
```

### Python

```python
from src import persistence

persistence.inspect_persistence()
# => {'appendonly': {'appendonly': 'yes'}, 'save': {'save': '3600 1 300 100 60 10000'}}

persistence.save_snapshot()
# => {'before': '2024-...', 'after': '2024-...'}
```

## Validation

- the persistence mode is visible from `CONFIG GET` output
- restart behavior matches the configured persistence mode
- the exercise explains why the observed result happened

## Failure modes and tradeoffs

- stronger durability often costs more write overhead (`appendfsync always` forces an fsync on every write)
- RDB snapshots may lose all writes since the last snapshot
- `SAVE` blocks the server; always prefer `BGSAVE` in production
- `BGSAVE` forks the process, which can cause latency spikes on large datasets due to copy-on-write memory. The `fork()` syscall itself is fast, but Linux marks every page copy-on-write; when the parent (Redis) subsequently writes to a page, the kernel copies it. On a large Redis with heavy writes during the snapshot, this can briefly approach 2× memory usage and stall command processing while pages are duplicated
- not every tutorial environment matches production persistence settings
- hybrid mode (RDB+AOF) is the recommended default for Redis 4+

## Stretch goal

Run the same data flow under different Redis persistence options and compare outcomes using `CONFIG SET`.

---

[← Lua and Server-Side Logic](05-lua-and-server-side-logic.md) | [Next: Caching Patterns →](07-caching-patterns.md)
