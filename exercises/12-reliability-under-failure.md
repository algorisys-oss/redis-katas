# Exercise 12: Reliability Under Failure

[← Distributed Locking](11-distributed-locking.md) | [Next: Replication, Sentinel, and HA →](13-replication-sentinel-and-high-availability.md)

## Objective

Make failure handling a first-class part of the Redis learning path, with a focus on idempotency patterns.

## Prerequisites

- you understand retries and stateful workflows
- you are comfortable simulating failure conditions

## Technical explanation

This kata covers:

- **process crashes** — a workflow stops mid-execution and leaves partial state in Redis
- **network interruptions** — a command succeeds on the server but the client never receives the response
- **retries** — repeating a failed operation is safe only when the operation is idempotent
- **idempotency keys** — use `SET key value NX EX ttl` to claim a request identifier before doing work; subsequent retries see the key exists and skip the duplicate
- **duplicate work and recovery behavior** — understand why "exactly once" is a myth in distributed systems and what "at least once with idempotent handling" actually looks like

## Live coding

Both backends include a reliability module that demonstrates workflow state tracking and idempotency. Use the live playground demos:

1. **Retry after failure** — set workflow state to "started", simulate a crash, then set state to "retrying" and observe both keys
2. **Idempotency key** — claim a request ID with `SET NX`; the second attempt fails, proving the guard works

### Elixir

```elixir
RedisKatas.Reliability.retry_workflow("order-42")
RedisKatas.Reliability.claim_idempotency("req-abc", 300)
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as reliability from "./src/reliability.js";
await reliability.setStage("order-42", "started");
await reliability.getStage("order-42");
// => "started"

await reliability.claimIdempotency("req-abc", 300);
// => true  (first claim)

await reliability.claimIdempotency("req-abc", 300);
// => false  (already claimed)
```

## Validation

- failures are simulated intentionally
- retry behavior is observable through Redis state
- the exercise teaches when idempotency keys are necessary

## Failure modes and tradeoffs

- retries can make side effects worse without safeguards (double charges, duplicate emails)
- exactly-once thinking often hides real system behavior
- idempotency keys need their own TTL to avoid growing unboundedly
- failure testing needs to be deliberate, not accidental

## Stretch goal

Build a multi-step workflow where each step records its completion in Redis, and demonstrate safe resumption after a mid-workflow crash.

---

[← Distributed Locking](11-distributed-locking.md) | [Next: Replication, Sentinel, and HA →](13-replication-sentinel-and-high-availability.md)
