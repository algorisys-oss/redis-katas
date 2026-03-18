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

1. Enqueue jobs using `LPUSH` to a `jobs` list
2. Dequeue jobs using `RPOP` (FIFO order)
3. Track in-progress jobs in a `processing` set
4. On success, remove from the processing set
5. On failure, re-enqueue with a retry count stored in a hash
6. After 3 retries, move to a `dead-letter` list

### Redis structures used

- **list** (`jobs`) — the work queue
- **list** (`dead-letter`) — permanently failed jobs
- **hash** (`job:<id>:meta`) — retry count and status

### Elixir modules involved

- `RedisKatas.Capstone.enqueue_job/1` — push a job ID
- `RedisKatas.Capstone.dequeue_job/0` — pop the next job
- `RedisKatas.Capstone.list_jobs/0` — inspect the queue

### Expected failure modes

- a worker crashes after dequeue but before completing work; the job is lost unless tracked in the processing set
- retry storms: a poisoned job fails repeatedly and consumes resources
- the dead-letter list grows unbounded without monitoring

## Capstone B: Cache-Plus-Database Consistency

### Requirements

1. Read from Redis cache first (`cache:user:<id>`)
2. On miss, fetch from the source and populate the cache with a TTL
3. On write, invalidate the cache entry and update the source
4. Verify that a subsequent read after invalidation returns fresh data

### Redis structures used

- **string** (`cache:user:<id>`) — cached user data with TTL

### Elixir modules involved

- `RedisKatas.Capstone.refresh_user_cache/1` — invalidate and re-populate

### Expected failure modes

- cache stampede on invalidation under high concurrency
- stale reads if the invalidation fails silently
- TTL too long serves outdated data; TTL too short defeats caching

## Live coding

The `RedisKatas.Capstone` module provides both capstone workflows. Use the live playground demos:

1. **Job queue capstone** — enqueue a job, inspect the queue, and dequeue it
2. **Cache consistency capstone** — populate cache, read it, invalidate, and observe the re-population

Available operations in `iex`:

```elixir
RedisKatas.Capstone.enqueue_job("job-42")
RedisKatas.Capstone.list_jobs()
RedisKatas.Capstone.dequeue_job()
RedisKatas.Capstone.refresh_user_cache(42)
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

Add observability to both capstones: count enqueue/dequeue events, cache hit/miss ratios, and retry counts using Redis counters.
