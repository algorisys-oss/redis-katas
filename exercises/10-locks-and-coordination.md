# Exercise 10: Locks and Coordination

[← Advanced Redis Features](09-advanced-redis-features.md) | [Next: Distributed Locking →](11-distributed-locking.md)

## Objective

Build a Redis-backed lock for coordination in a single Redis deployment.

## Prerequisites

- you understand TTLs and atomic commands
- you understand why concurrent work can conflict

## Technical explanation

This kata covers:

- `SET key token NX EX ttl` — acquire a lock only if it does not already exist, with an automatic expiration
- unique lock ownership tokens (UUIDs or random strings) to prevent one client from releasing another's lock
- why unlocks must check ownership — a Lua script compares the stored token before calling `DEL`
- lease duration and expiration tradeoffs
- the limits of a simple lock: it coordinates, it does not guarantee correctness

### Acquiring a lock

```
SET lock:job-42 token-abc NX EX 10
```

- `NX` — only set if the key does not exist (atomic acquire)
- `EX 10` — auto-expire after 10 seconds (prevents deadlock if the holder crashes)
- Returns `"OK"` if acquired, `nil` if already held

### Releasing a lock safely

A naive `DEL lock:job-42` is dangerous: if the lock expired and another client acquired it, you would delete their lock. The safe pattern uses a Lua script that checks ownership:

```lua
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
```

This compares the stored token with the caller's token atomically. It returns `1` if the lock was released, `0` if the token did not match.

Called as: `EVAL script 1 lock:job-42 token-abc`

### Why not just GET then DEL?

Two separate commands (`GET` + `DEL`) create a race: between the `GET` and the `DEL`, the lock could expire and be re-acquired by another client. The Lua script runs atomically, eliminating this window.

## Live coding

Both backends include a lock module that implements acquire and release with token validation. Use the live playground demos:

1. **Acquire a lock** — `SET NX EX` with a unique token and inspect the TTL
2. **Safe unlock** — the Lua script checks the token before deleting the key

### Elixir

```elixir
RedisKatas.Lock.acquire("lock:job-42", "token-abc", 10)
# => {:ok, "OK"}

RedisKatas.Lock.ttl("lock:job-42")
# => {:ok, 10}

RedisKatas.Lock.release("lock:job-42", "token-abc")
# => {:ok, 1}  (released)

RedisKatas.Lock.release("lock:job-42", "wrong-token")
# => {:ok, 0}  (not released, token mismatch)
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as lock from "./src/lock.js";
await lock.acquire("lock:job-42", "token-abc", 10);
// => true

await lock.ttl("lock:job-42");
// => 10

await lock.release("lock:job-42", "token-abc");
// => true  (released)

await lock.release("lock:job-42", "wrong-token");
// => false  (not released, token mismatch)
```

### Python

```python
from src import lock

lock.acquire("lock:job-42", "token-abc", 10)
# => True

lock.ttl("lock:job-42")
# => 10

lock.release("lock:job-42", "token-abc")
# => True

lock.release("lock:job-42", "wrong-token")
# => False
```

## Validation

- only one caller acquires the lock at a time
- a stale owner cannot release another caller's lock
- tests cover success, contention, and expiration

## Failure modes and tradeoffs

- a lease can expire while work is still running, allowing a second client to acquire the lock
- process pauses (GC, scheduling) can create false confidence about lock ownership
- a lock is coordination, not proof of correctness; the protected resource must tolerate occasional double-execution
- clock drift does not affect single-node locks but matters in distributed scenarios (see Exercise 11)

## Stretch goal

Add lock renewal (`EXPIRE` or `PEXPIRE` to extend the lease) and discuss the new failure cases it introduces (renewal failure while holding the lock, renewal arriving after expiry).

---

[← Advanced Redis Features](09-advanced-redis-features.md) | [Next: Distributed Locking →](11-distributed-locking.md)
