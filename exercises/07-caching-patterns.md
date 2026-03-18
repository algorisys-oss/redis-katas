# Exercise 07: Caching Patterns

## Objective

Use Redis as a cache and coordination layer while keeping shared data consistent.

## Prerequisites

- you understand TTLs
- PostgreSQL is available when needed

## Technical explanation

This kata should cover:

- cache-aside
- write-through and write-behind coordination patterns
- invalidation and stale data
- choosing TTLs
- why a cache is not the same thing as durable storage

## Live coding

Create a `RedisKatas.Caching` module that:

1. reads from Redis first
2. falls back to PostgreSQL or a stubbed shared data source
3. writes the result into Redis on cache miss
4. invalidates or refreshes on update

## Validation

- cache hits and misses are easy to observe
- stale data behavior is demonstrated explicitly
- tests prove Redis and PostgreSQL stay aligned through update paths

## Failure modes and tradeoffs

- stale reads are part of the design problem
- TTLs that are too long or too short both hurt
- invalidation logic is often where bugs hide

## Stretch goal

Add instrumentation to count cache hits, misses, and refreshes.
