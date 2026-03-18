# Exercise 07: Caching Patterns

## Objective

Use Redis as a cache with clear invalidation and consistency boundaries.

## Technical explanation

This kata should cover:

- cache-aside
- write-through discussion
- stale data and invalidation
- TTL selection
- Redis in front of PostgreSQL

## Live coding

Add caching to a read-heavy feature that:

1. reads from PostgreSQL on cache miss
2. stores the result in Redis
3. refreshes or invalidates on update

## Validation

- cache hits and misses are observable
- stale data behavior is understood
- the source of truth remains clear

## Stretch goal

Measure the difference between cached and uncached reads.

## Notes

Status: placeholder kata to be expanded.
