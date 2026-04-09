# Exercise 04: Atomicity and Transactions

[← Modeling](03-modeling.md) | [Next: Lua and Server-Side Logic →](05-lua-and-server-side-logic.md)

## Objective

See how Redis handles concurrent updates and how to prevent lost work.

## Prerequisites

- you understand strings and counters
- you can run concurrent tasks or processes

## Technical explanation

This kata explains:

- why single commands are atomic in Redis (single-threaded execution model)
- why multiple commands can still race when a read-modify-write spans round-trips
- how `MULTI` and `EXEC` bundle commands into a single atomic batch
- how `WATCH` enables optimistic locking by aborting a transaction when a watched key changes
- when retries are part of the design, not a bug

### Transaction commands

- `MULTI` — start a transaction block; subsequent commands are queued, not executed
- `EXEC` — execute all queued commands atomically; returns an array of results, or `nil` if a watched key changed
- `DISCARD` — abort the transaction and discard all queued commands without executing them
- `WATCH key [key ...]` — mark keys for optimistic locking; if any watched key is modified by another client before `EXEC`, the transaction is aborted (returns `nil`)
- `UNWATCH` — cancel all `WATCH` monitors

### A worked race example

Suppose `inventory:item-1` starts at `10` and two clients each try to reserve one unit at the same instant using a naive read-modify-write:

```
time   client A                       client B                       key value
----   ---------                      ---------                      ---------
t0                                                                   10
t1     val = GET inventory:item-1                                    10   (A read 10)
t2                                    val = GET inventory:item-1     10   (B read 10)
t3     SET inventory:item-1 9                                        9    (A wrote 9)
t4                                    SET inventory:item-1 9         9    (B wrote 9)
```

Both clients believe they decremented successfully. The final value is `9`, but two units were reserved — one decrement was **lost**. This is the lost-update race that `WATCH` exists to detect. Note that no individual command was non-atomic; the bug lives in the *gap between* the `GET` and the `SET`.

### The WATCH/MULTI/EXEC pattern

```
WATCH inventory:item-1
val = GET inventory:item-1
MULTI
SET inventory:item-1 (val - 1)
EXEC
# => returns results if no conflict, or nil if another client modified the key
```

If `EXEC` returns `nil`, the caller must retry the entire `WATCH`/read/`MULTI`/`EXEC` cycle. **`WATCH` does not lock the key** — it does not block other writers. It is a *conflict detector*: it tells `EXEC` to refuse the transaction if the watched key changed between `WATCH` and `EXEC`. If you come from SQL, this is **optimistic** concurrency control, not `SELECT ... FOR UPDATE`.

A complete retry loop in pseudocode:

```
loop:
  WATCH inventory:item-1
  val = GET inventory:item-1
  if val <= 0:
    UNWATCH                       # nothing to do; release the watch
    return :out_of_stock
  MULTI
  SET inventory:item-1 (val - 1)
  result = EXEC
  if result is nil:
    continue                       # conflict — retry from the top
  return :ok
```

In practice you cap the number of retries (e.g., 5) and return an error so high-contention keys don't loop forever — see "Failure modes" below.

### What WATCH actually watches

`WATCH key` fires on **any modification to that key**, regardless of which command caused it:

- `SET`, `DEL`, `EXPIRE` (when it changes the key), `INCR`, `APPEND`, etc.
- `HSET`/`HDEL` on a hash key — `WATCH user:42` will trigger if *any* field on that hash changes; you cannot watch a single field
- key expiration counts as a modification: if the watched key TTLs out before `EXEC`, the transaction is aborted

This is coarser than many beginners expect. If you need per-field optimistic locking, model the field as a separate key or move the logic into Lua (kata 05).

## Live coding

Both backends include an atomicity module that demonstrates both the problem and the solution. Use the live playground demos:

1. **Naive update** — two concurrent clients read the same inventory value, both decrement, and one update is lost
2. **Watch and retry** — `WATCH` detects the conflict and the transaction returns `nil`, signaling the caller to retry

### Elixir

```elixir
RedisKatas.Atomicity.naive_decrement_race("inventory:item-1")
RedisKatas.Atomicity.watch_conflict_demo("inventory:item-1")
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as atomicity from "./src/atomicity.js";
await atomicity.naiveRaceCondition();
await atomicity.watchConflict();
```

### Python

```python
from src import atomicity

atomicity.naive_race_condition()
# => {'trace': ['client-1 read 10 and wrote 9', ...], 'final_value': '9'}

atomicity.watch_conflict()
# => {'watched_value': '2', 'conflict': 1, 'exec_result': None}
```

## Validation

- the race condition can be reproduced
- the corrected version prevents lost updates
- tests prove conflict handling and retry behavior

## Failure modes and tradeoffs

- optimistic locking can fail under contention and require retries; high-contention keys may need a different approach
- `MULTI`/`EXEC` does not support rollback; if one command in the batch fails (e.g., wrong type), the others still execute — use `DISCARD` to abort before `EXEC` if you detect a problem while queueing
- transactions do not magically solve poor data models
- you cannot read results inside a `MULTI` block; all commands are queued and results are returned only after `EXEC`
- complex workflows with conditional logic may be cleaner in Lua (see Exercise 05) since Lua scripts can read intermediate values

## Stretch goal

Compare the transaction implementation with a Lua script for the same use case.

---

[← Modeling](03-modeling.md) | [Next: Lua and Server-Side Logic →](05-lua-and-server-side-logic.md)
