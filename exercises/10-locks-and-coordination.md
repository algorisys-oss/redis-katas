# Exercise 10: Locks and Coordination

## Objective

Implement a Redis-backed lock for single-deployment coordination.

## Technical explanation

This kata should cover:

- `SET NX EX`
- ownership tokens
- safe release patterns
- lease expiration
- common lock pitfalls

## Live coding

Build a simple lock module that:

1. acquires a lock
2. protects a critical section
3. releases only when ownership matches

## Validation

- only one worker enters the protected section at a time
- ownership checks prevent accidental unlocks
- expiry behavior is visible

## Stretch goal

Simulate a long-running task that outlives its lease.

## Notes

Status: placeholder kata to be expanded.
