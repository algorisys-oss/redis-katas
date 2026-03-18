# Exercise 15: Performance and Observability

## Objective

Measure Redis behavior and learn how to reason about performance problems.

## Prerequisites

- you understand the data structures and workloads from earlier katas
- you can generate some repeatable traffic

## Technical explanation

This kata should cover:

- memory usage
- eviction policy behavior
- hot keys
- latency sources
- `INFO` and `SLOWLOG`

## Live coding

Create a `RedisKatas.Observability` exercise that:

1. generates a small workload
2. inspects key metrics
3. triggers one performance smell
4. applies one improvement and compares the result

## Validation

- the workload is measurable
- at least one bottleneck is explained clearly
- before-and-after observations are captured

## Failure modes and tradeoffs

- optimization without measurement is misleading
- a hot key can dominate an otherwise healthy system
- memory tuning decisions affect eviction and latency

## Stretch goal

Record a small benchmark table as part of the kata output.
