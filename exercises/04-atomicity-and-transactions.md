# Exercise 04: Atomicity and Transactions

## Objective

Understand how Redis handles concurrent updates and multi-step changes safely.

## Technical explanation

This kata should cover:

- the Redis execution model
- race conditions
- `MULTI` and `EXEC`
- optimistic locking with `WATCH`
- tradeoffs between simplicity and correctness

## Live coding

Implement a small workflow that:

1. demonstrates a race condition
2. fixes it with transactions
3. retries after a `WATCH` conflict

## Validation

- conflicting writes are observable
- the fixed workflow prevents lost updates
- tests capture the success and retry behavior

## Stretch goal

Compare a transaction-based solution with a Lua-based solution.

## Notes

Status: placeholder kata to be expanded.
