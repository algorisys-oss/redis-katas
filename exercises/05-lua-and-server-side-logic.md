# Exercise 05: Lua and Server-Side Logic

[← Atomicity and Transactions](04-atomicity-and-transactions.md) | [Next: Persistence and Durability →](06-persistence-and-durability.md)

## Objective

Move multi-step logic into Redis so a workflow runs atomically on the server side.

## Prerequisites

- you understand why multi-command flows can race
- you are comfortable with the transactions kata

## Technical explanation

This kata explains:

- how Redis executes Lua scripts atomically with `EVAL`
- when scripts are simpler than repeated round-trips
- how keys and arguments are passed into a script via `KEYS` and `ARGV`
- why scripts are powerful but must stay understandable
- the difference between `EVAL` (inline scripts) and `EVALSHA` (cached by SHA)

### EVAL syntax

```
EVAL "script" numkeys key [key ...] arg [arg ...]
```

- `numkeys` — how many of the following arguments are key names
- `KEYS[1]`, `KEYS[2]`, ... — key names inside the Lua script (1-indexed)
- `ARGV[1]`, `ARGV[2]`, ... — non-key arguments inside the script

### Lua API inside Redis

- `redis.call('COMMAND', ...)` — execute a Redis command; raises an error on failure
- `redis.pcall('COMMAND', ...)` — like `redis.call` but returns errors instead of raising
- `tonumber(value)` — convert a string to a number (Redis returns strings for most values)
- Return values are automatically converted: Lua numbers become Redis integers, Lua strings become bulk strings, Lua tables become arrays

### Rate limiter script

This script increments a counter, sets a TTL on first use, and checks the limit atomically:

```lua
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
local ttl = redis.call('TTL', KEYS[1])
local allowed = current <= tonumber(ARGV[1])
return {allowed and 1 or 0, current, ttl}
```

Called as: `EVAL script 1 rate-limit:user-42 5 60` — key is `rate-limit:user-42`, limit is `5`, TTL is `60` seconds.

### Stock decrement script

Guards against negative stock and decrements atomically:

```lua
local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
local amount = tonumber(ARGV[1])
if stock < amount then
  return {'error', stock}
end
local remaining = stock - amount
redis.call('SET', KEYS[1], remaining)
return {'ok', remaining}
```

### Script caching

- `EVALSHA sha1 numkeys key [key ...] arg [arg ...]` — run a previously cached script by its SHA1 hash
- `SCRIPT LOAD "script"` — cache a script and return its SHA1 hash
- `SCRIPT EXISTS sha1 [sha1 ...]` — check if scripts are cached
- `SCRIPT FLUSH` — clear the script cache

### Redis Functions (Redis 7+)

Redis 7 introduced the `FUNCTION` API as a managed alternative to `EVAL`. Functions are loaded once and stored server-side, surviving restarts:

```
FUNCTION LOAD "#!lua name=mylib\nredis.register_function('my_func', function(keys, args) ... end)"
FCALL my_func 1 key1 arg1
FUNCTION LIST
FUNCTION DELETE mylib
```

This kata uses `EVAL` for simplicity since it works on all Redis versions, but production deployments on Redis 7+ should prefer `FUNCTION` for better lifecycle management.

## Live coding

Both backends include a Lua module with two complete scripts. Use the live playground demos:

1. **Rate limiter script** — increment a counter, set its TTL on first use, and reject requests after the limit
2. **Stock decrement script** — guard against negative stock and atomically decrement

### Elixir

```elixir
RedisKatas.Lua.rate_limit("api:user-42", 5, 60)
# => {:ok, [1, 1, 60]}  (allowed=1, count=1, ttl=60)

RedisKatas.Lua.rate_limit("api:user-42", 5, 60)
# => {:ok, [1, 2, 59]}  (allowed=1, count=2, ttl=59)

RedisKatas.Lua.decrement_stock("inventory:item-1", 1)
# => {:ok, ["ok", 4]}  or {:ok, ["error", 0]}
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as lua from "./src/lua.js";
await lua.rateLimiter("api:user-42", 5, 60);
// => [1, 1, 60]  (allowed=1, count=1, ttl=60)

await lua.rateLimiter("api:user-42", 5, 60);
// => [1, 2, 59]  (allowed=1, count=2, ttl=59)

await lua.stockDecrement("inventory:item-1", 1);
// => ["ok", 4]  or ["error", 0]
```

### Python

```python
from src import lua

lua.rate_limiter("api:user-42", 5, 60)
# => [1, 1, 60]  (allowed=1, count=1, ttl=60)

lua.rate_limiter("api:user-42", 5, 60)
# => [1, 2, 59]

lua.stock_decrement("inventory:item-1", 1)
# => [b'ok', 4]  or [b'error', 0]
```

## Validation

- one script call performs the whole operation
- race conditions disappear for the covered workflow
- tests cover success, rejection, and TTL behavior

## Failure modes and tradeoffs

- scripts can become hard to maintain if they grow too large
- debugging is harder than plain application logic; use `redis.log()` inside scripts for visibility
- long-running scripts block Redis for all other clients (Redis is single-threaded)
- all keys accessed by a script should be declared in `KEYS` — this is required for cluster compatibility
- server-side logic should stay focused and well documented
- **non-determinism under classic replication**: avoid `TIME`, `SRANDMEMBER`, `RANDOMKEY`, etc. in scripts that are replicated by command, or call `redis.replicate_commands()` (default in Redis 5+) so the script's *effects* are replicated rather than the script itself
- **`NOSCRIPT` recovery**: when calling `EVALSHA`, the server may reply `NOSCRIPT` if the script was flushed (`SCRIPT FLUSH`) or after a replica failover that did not see the original `SCRIPT LOAD`. The client must fall back to `EVAL` (or re-load) and retry. Both Redix and ioredis handle this transparently when you use their high-level script helpers, but a hand-rolled client must implement it

## Stretch goal

Benchmark the Lua implementation against a multi-command client implementation to measure the round-trip savings.

---

[← Atomicity and Transactions](04-atomicity-and-transactions.md) | [Next: Persistence and Durability →](06-persistence-and-durability.md)
