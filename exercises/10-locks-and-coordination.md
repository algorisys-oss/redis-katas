# Exercise 10: Locks and Coordination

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

## Live coding

The `RedisKatas.Lock` module implements acquire and release with token validation. Use the live playground demos:

1. **Acquire a lock** — `SET NX EX` with a unique token and inspect the TTL
2. **Safe unlock** — a Lua script checks the token before deleting the key

Available operations in `iex`:

```elixir
RedisKatas.Lock.acquire("lock:job-42", "token-abc", 10)
RedisKatas.Lock.release("lock:job-42", "token-abc")
RedisKatas.Lock.ttl("lock:job-42")
```

## Validation

- only one caller acquires the lock at a time
- a stale owner cannot release another caller's lock
- tests cover success, contention, and expiration

## Failure modes and tradeoffs

- a lease can expire while work is still running, allowing a second client to acquire the lock
- process pauses (GC, scheduling) can create false confidence about lock ownership
- a lock is coordination, not proof of correctness; the protected resource must tolerate occasional double-execution

## Stretch goal

Add lock renewal and discuss the new failure cases it introduces (renewal failure while holding the lock).
