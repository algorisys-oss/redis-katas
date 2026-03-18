# Exercise 11: Distributed Locking

## Objective

Study distributed locking carefully, including its assumptions and limitations.

## Prerequisites

- you completed the single-node lock kata
- you are comfortable reasoning about failure and timing

## Technical explanation

This kata should cover:

- why distributed locking is harder than single-node locking
- Redlock as a common approach
- timing assumptions
- correctness versus availability
- when another coordination approach is more appropriate

## Live coding

Create a `RedisKatas.DistributedLock` design or implementation exercise that:

1. models acquiring a lock across multiple nodes
2. records elapsed time against lease duration
3. reasons about partial success and release behavior

## Validation

- assumptions are spelled out explicitly
- tests or notes cover partial-failure scenarios
- the kata explains both the benefits and criticisms of the approach

## Failure modes and tradeoffs

- network delay and clock assumptions matter
- a distributed lock can still be the wrong abstraction
- availability and safety pressures often pull in different directions

## Stretch goal

Compare the exercise with a database-backed lease or a queue-based coordination strategy.
