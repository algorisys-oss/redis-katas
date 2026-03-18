# Exercise 04: Atomicity and Transactions

## Objective

See how Redis handles concurrent updates and how to prevent lost work.

## Prerequisites

- you understand strings and counters
- you can run multiple Elixir tasks or processes

## Technical explanation

This kata explains:

- why single commands are atomic in Redis (single-threaded execution model)
- why multiple commands can still race when a read-modify-write spans round-trips
- how `MULTI` and `EXEC` bundle commands into a single atomic batch
- how `WATCH` enables optimistic locking by aborting a transaction when a watched key changes
- when retries are part of the design, not a bug

## Live coding

The `RedisKatas.Atomicity` module demonstrates both the problem and the solution. Use the live playground demos:

1. **Naive update** — two concurrent clients read the same inventory value, both decrement, and one update is lost
2. **Watch and retry** — `WATCH` detects the conflict and the transaction returns `nil`, signaling the caller to retry

Available operations in `iex`:

```elixir
RedisKatas.Atomicity.naive_decrement_race("inventory:item-1")
RedisKatas.Atomicity.watch_conflict_demo("inventory:item-1")
```

## Validation

- the race condition can be reproduced
- the corrected version prevents lost updates
- tests prove conflict handling and retry behavior

## Failure modes and tradeoffs

- optimistic locking can fail under contention and require retries
- transactions do not magically solve poor data models
- complex workflows may be cleaner in Lua (see Exercise 05)
- `MULTI`/`EXEC` does not support rollback; if one command in the batch fails, the others still execute

## Stretch goal

Compare the transaction implementation with a Lua script for the same use case.
