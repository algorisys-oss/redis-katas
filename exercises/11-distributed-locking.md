# Exercise 11: Distributed Locking

## Objective

Examine distributed locking and the tradeoffs around correctness and availability.

## Technical explanation

This kata should cover:

- why distributed locking is hard
- Redlock at a high level
- timing assumptions
- critiques and caveats
- when a lock is not enough

## Live coding

Implement and test a distributed lock workflow that:

1. acquires across multiple Redis nodes
2. handles partial failure
3. reasons about lease timing

## Validation

- assumptions are made explicit
- failure behavior is observable
- tradeoffs are documented, not hidden

## Stretch goal

Compare distributed locking with a database-backed coordination alternative.

## Notes

Status: placeholder kata to be expanded.
