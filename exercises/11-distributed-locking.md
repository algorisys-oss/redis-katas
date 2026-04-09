# Exercise 11: Distributed Locking

[← Locks and Coordination](10-locks-and-coordination.md) | [Next: Reliability Under Failure →](12-reliability-under-failure.md)

## Objective

Study distributed locking carefully, including its assumptions and limitations.

## Prerequisites

- you completed the single-node lock kata
- you are comfortable reasoning about failure and timing

## Technical explanation

This kata covers:

- why distributed locking is harder than single-node locking
- **Redlock** — acquire the same lock on N independent Redis nodes; success requires a quorum (majority) within the lease window minus elapsed acquisition time
- timing assumptions: Redlock assumes bounded clock drift and bounded network delay
- correctness versus availability tradeoffs
- when another coordination approach (database leases, queue-based work distribution) is more appropriate

### The Kleppmann critique

Martin Kleppmann's analysis ("How to do distributed locking", 2016) argues that Redlock's safety depends on timing assumptions that real systems routinely violate. Key points:

- a process pause (GC, page fault) after acquiring the lock can outlast the lease
- without fencing tokens (monotonically increasing values checked by the resource), a delayed client can corrupt shared state even after its lock expired
- if you need correctness, use a consensus system (ZooKeeper, etcd) with fencing; if you only need best-effort coordination, a single Redis node with `SET NX EX` is simpler and equally valid

The Redlock author's response emphasizes that the algorithm is safe under reasonable timing bounds. Both perspectives are worth understanding.

> ⚠️ **This kata is a structural walk-through, not a Redlock implementation.** The "nodes" are simulated as namespaced keys (`{node-a}lock:job-42`, `{node-b}lock:job-42`, …) on a single Redis instance. A real Redlock requires:
> - **N independent Redis processes** on different machines (typically 5)
> - **Acquisition timing**: measure elapsed time across all `SET NX` calls and subtract from the lease window before deciding the lock is valid
> - **Quorum math** under partition: a single-instance simulation cannot model network partitions
> - **Fencing tokens** at the *resource* layer to survive process pauses (see the Kleppmann critique below)
>
> Do not lift this code into production. Use a battle-tested library (`redlock-rb`, `node-redlock`, `Redisson`) or, for correctness-critical workloads, a consensus system (etcd, ZooKeeper).

## Live coding

Both backends include a distributed lock module that simulates multi-node acquisition using namespaced keys on a single Redis instance. Use the live playground demos:

1. **Quorum acquisition** — attempt `SET NX EX` on three logical nodes and count successes
2. **Partial failure** — one node has a conflicting token; the quorum fails and partial locks are cleaned up

### Elixir

```elixir
RedisKatas.DistributedLock.acquire_quorum("job-42", "token-abc", 10, ["node-a", "node-b", "node-c"])
RedisKatas.DistributedLock.cleanup_partial("job-42", ["node-a", "node-b", "node-c"])
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as dl from "./src/distributed-lock.js";
await dl.acquireQuorum("lock:job-42", "token-abc", 10, ["node-a", "node-b", "node-c"]);
// => { results: [...], quorum: 3, acquired: true }

await dl.releaseAll("lock:job-42", ["node-a", "node-b", "node-c"]);
```

### Python

```python
from src import distributed_lock as dl

dl.acquire_quorum("job-42", "token-abc", 10, ["node-a", "node-b", "node-c"])
# => {'results': [...], 'quorum': 3, 'acquired': True}

dl.release_all("job-42", ["node-a", "node-b", "node-c"])
```

## Validation

- assumptions are spelled out explicitly
- tests or notes cover partial-failure scenarios
- the kata explains both the benefits and criticisms of the approach

## Failure modes and tradeoffs

- network delay and clock assumptions matter; exceeding them breaks safety
- a distributed lock can still be the wrong abstraction for many workloads
- availability and safety pressures often pull in different directions
- simulating multiple nodes via namespaced keys demonstrates the algorithm but does not reproduce real network partitions

## Stretch goal

Compare the exercise with a database-backed lease or a queue-based coordination strategy.

---

[← Locks and Coordination](10-locks-and-coordination.md) | [Next: Reliability Under Failure →](12-reliability-under-failure.md)
