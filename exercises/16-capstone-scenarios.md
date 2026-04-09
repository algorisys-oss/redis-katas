# Exercise 16: Capstone Scenarios

[← Performance and Observability](15-performance-and-observability.md) | [Next: Security and ACLs →](17-security-and-acls.md)

## Objective

Combine multiple Redis techniques into realistic, production-shaped exercises.

## Prerequisites

- you completed the earlier data structure, concurrency, and failure katas
- you are ready to combine multiple tradeoffs in one design

## Technical explanation

This kata brings together topics such as:

- queues or streams for work distribution
- caching for read performance
- locking for coordination
- retries and idempotency for reliability
- observability for debugging

## Capstone A: Job Queue with Retries

### Requirements

1. Enqueue jobs using `LPUSH jobs job-id` — pushes onto the **head** of the underlying Redis list
2. Dequeue jobs using `RPOP jobs` from the **tail** of the underlying list, which is the *oldest* element because we always push to the head
3. On success, the job is done
4. On failure, re-enqueue the job for retry

> **Orientation:** Redis list commands are named after the *physical* end of the list (`L` = head/left, `R` = tail/right). To get FIFO ("first in, first out") order from a single list you must push to one end and pop from the other. We use `LPUSH` + `RPOP` here. The equivalent inverted convention is `RPUSH` + `LPOP` — pick one and stay consistent within a queue.

### Redis commands used

- `LPUSH jobs job-42` — add a job to the head of the list
- `RPOP jobs` — atomically remove and return the tail element (the oldest)
- `LRANGE jobs 0 -1` — inspect the current queue contents
- `LLEN jobs` — check the queue depth

### Backend modules involved

- `enqueue_job` / `enqueueJob` — push a job ID onto the queue
- `dequeue_job` / `dequeueJob` — pop the next job
- `list_jobs` / `listJobs` — inspect the queue

### Design discussion: extending with reliability

The basic `LPUSH`/`RPOP` pattern loses jobs if a worker crashes after dequeue. A production queue would add:

- **Processing tracking** — `SADD processing job-42` after dequeue, `SREM processing job-42` after completion; use `SMEMBERS processing` to find orphaned jobs
- **Retry counts** — `HINCRBY job:job-42:meta retries 1` to track attempts; `HGET job:job-42:meta retries` to check before re-enqueue
- **Dead-letter queue** — `LPUSH dead-letter job-42` after max retries
- **Blocking pop** — `BRPOP jobs 0` blocks until a job arrives instead of polling with `RPOP`
- **Atomic move** — `LMOVE jobs processing RIGHT LEFT` atomically moves a job from one list to another in a single command. The blocking variant is `BLMOVE jobs processing RIGHT LEFT 0`. The legacy commands `RPOPLPUSH` and `BRPOPLPUSH` still work but are deprecated since Redis 6.2 — prefer `LMOVE`/`BLMOVE` in new code

### Expected failure modes

- a worker crashes after dequeue but before completing work; the job is lost without processing tracking
- retry storms: a poisoned job fails repeatedly and consumes resources
- the dead-letter list grows unbounded without monitoring
- `RPOP` returns `nil` when the queue is empty; use `BRPOP` to avoid busy-waiting

## Capstone B: Cache-Plus-Database Consistency

### Requirements

1. Read from Redis cache first: `GET cache:user:42`
2. On miss (returns `nil`), fetch from the source and populate: `SET cache:user:42 json EX 60`
3. On write, invalidate the cache: `DEL cache:user:42`
4. Verify that a subsequent read after invalidation returns fresh data from the source

### Redis commands used

- `GET cache:user:42` — check the cache
- `SET cache:user:42 json EX 60` — populate with a 60-second TTL
- `DEL cache:user:42` — invalidate on update

### Backend modules involved

- `refresh_user_cache` / `refreshCachedUser` — invalidate and re-populate
- `fetch_user` / `cacheGet` — cache-aside read with fallback
- `invalidate_user` / `cacheInvalidate` — delete the cached entry

### Design discussion: consistency patterns

- **Cache-aside** (implemented) — the application manages both the cache and the source; simplest but requires careful invalidation
- **Write-through** — every write updates the cache and the source together; no stale reads but higher write latency
- **Write-behind** — writes go to the cache and are asynchronously flushed to the source; lowest write latency but data loss risk
- **Cache stampede mitigation** — when many clients miss at the same time, use `SET NX` with a short TTL as a "lock" so only one client rebuilds the cache

### Expected failure modes

- cache stampede on invalidation under high concurrency
- stale reads if the invalidation fails silently (e.g., network error between `DEL` and the source write)
- TTL too long serves outdated data; TTL too short defeats caching

## Live coding

Both backends provide capstone modules with both workflows. Use the live playground demos:

1. **Job queue capstone** — enqueue a job, inspect the queue, and dequeue it
2. **Cache consistency capstone** — populate cache, read it, invalidate, and observe the re-population

### Elixir

```elixir
# Job queue
RedisKatas.Capstone.enqueue_job("job-42")
RedisKatas.Capstone.list_jobs()
# => {:ok, ["job-42"]}
RedisKatas.Capstone.dequeue_job()
# => {:ok, "job-42"}

# Cache consistency
RedisKatas.Capstone.refresh_user_cache(42)
# => {:ok, %{source: :origin, value: %{id: 42, name: "Rajesh", ...}}}
RedisKatas.Caching.fetch_user(42)
# => {:ok, %{source: :cache, value: ...}}  (cache hit)
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as capstone from "./src/capstone.js";
import { sourceUser } from "./src/caching.js";

// Job queue
await capstone.enqueueJob("job-42");
await capstone.listJobs();
// => ["job-42"]
await capstone.dequeueJob();
// => "job-42"

// Cache consistency
await capstone.refreshCachedUser(42, sourceUser(42), 60);
```

### Python

```python
from src import capstone

# Job queue
capstone.enqueue_job("job-42")
capstone.list_jobs()
# => ['job-42']
capstone.dequeue_job()
# => 'job-42'

# Cache consistency
capstone.refresh_cached_user(42)
# => {'source': 'origin', 'value': {'id': 42, 'name': 'Rajesh', ...}}

from src import caching
caching.fetch_user(42)
# => {'source': 'cache', 'value': ...}
```

## Validation

- the capstone uses multiple Redis ideas coherently
- the exercise includes both happy path and failure analysis
- the implementation is testable or directly observable through the playground console

## Failure modes and tradeoffs

- realistic systems combine failure modes from multiple simpler katas
- correctness and operational simplicity often compete
- documentation matters as much as code at this stage

## Stretch goal

Add observability to both capstones: use `INCR` counters (e.g., `stats:enqueue`, `stats:dequeue`, `stats:cache-hit`, `stats:cache-miss`) to track operational metrics, and inspect them with `MGET`.

---

[← Performance and Observability](15-performance-and-observability.md) | [Next: Security and ACLs →](17-security-and-acls.md)
