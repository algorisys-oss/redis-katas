# Exercise 05: Lua and Server-Side Logic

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

### Redis Functions (Redis 7+)

Redis 7 introduced the `FUNCTION` API as a managed alternative to `EVAL`. Functions are loaded once and stored server-side, making them easier to manage in production:

```
FUNCTION LOAD "#!lua name=mylib\nredis.register_function('my_func', function(keys, args) ... end)"
FCALL my_func 1 key1 arg1
```

This kata uses `EVAL` for simplicity since it works on all Redis versions, but production deployments on Redis 7+ should prefer `FUNCTION` for better lifecycle management.

## Live coding

The `RedisKatas.Lua` module includes two complete Lua scripts. Use the live playground demos:

1. **Rate limiter script** — increment a counter, set its TTL on first use, and reject requests after the limit
2. **Stock decrement script** — guard against negative stock and atomically decrement

Available operations in `iex`:

```elixir
RedisKatas.Lua.rate_limit("api:user-42", 5, 60)
RedisKatas.Lua.decrement_stock("inventory:item-1", 1)
```

## Validation

- one script call performs the whole operation
- race conditions disappear for the covered workflow
- tests cover success, rejection, and TTL behavior

## Failure modes and tradeoffs

- scripts can become hard to maintain if they grow too large
- debugging is harder than plain Elixir logic
- long-running scripts block Redis for all other clients
- server-side logic should stay focused and well documented

## Stretch goal

Benchmark the Lua implementation against a multi-command client implementation to measure the round-trip savings.
