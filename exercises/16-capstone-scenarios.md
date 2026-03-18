# Exercise 16: Capstone Scenarios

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

1. Enqueue jobs using `LPUSH jobs job-id` (new jobs enter the tail of the logical queue)
2. Dequeue jobs using `RPOP jobs` (FIFO — oldest job first)
3. On success, the job is done
4. On failure, re-enqueue the job for retry

### Redis commands used

- `LPUSH jobs job-42` — add a job to the queue
- `RPOP jobs` — atomically remove and return the oldest job
- `LRANGE jobs 0 -1` — inspect the current queue contents
- `LLEN jobs` — check the queue depth

### Elixir modules involved

- `RedisKatas.Capstone.enqueue_job/1` — push a job ID onto the queue
- `RedisKatas.Capstone.dequeue_job/0` — pop the next job
- `RedisKatas.Capstone.list_jobs/0` — inspect the queue

### Design discussion: extending with reliability

The basic `LPUSH`/`RPOP` pattern loses jobs if a worker crashes after dequeue. A production queue would add:

- **Processing tracking** — `SADD processing job-42` after dequeue, `SREM processing job-42` after completion; use `SMEMBERS processing` to find orphaned jobs
- **Retry counts** — `HINCRBY job:job-42:meta retries 1` to track attempts; `HGET job:job-42:meta retries` to check before re-enqueue
- **Dead-letter queue** — `LPUSH dead-letter job-42` after max retries
- **Blocking pop** — `BRPOP jobs 0` blocks until a job arrives instead of polling with `RPOP`
- **Atomic move** — `RPOPLPUSH jobs processing` (deprecated in Redis 6.2) or `LMOVE jobs processing RIGHT LEFT` atomically moves a job from one list to another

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

### Elixir modules involved

- `RedisKatas.Capstone.refresh_user_cache/1` — invalidate and re-populate
- `RedisKatas.Caching.fetch_user/1` — cache-aside read with fallback
- `RedisKatas.Caching.invalidate_user/1` — delete the cached entry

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

The `RedisKatas.Capstone` module provides both capstone workflows. Use the live playground demos:

1. **Job queue capstone** — enqueue a job, inspect the queue, and dequeue it
2. **Cache consistency capstone** — populate cache, read it, invalidate, and observe the re-population

Available operations in `iex`:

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
