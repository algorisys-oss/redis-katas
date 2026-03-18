# Exercise 04: Atomicity and Transactions

## Objective

See how Redis handles concurrent updates and how to prevent lost work.

## Prerequisites

- you understand strings and counters
- you can run multiple Elixir tasks or processes

## Technical explanation

This kata should explain:

- why single commands are atomic
- why multiple commands can still race
- how `MULTI` and `EXEC` bundle work
- how `WATCH` enables optimistic locking
- when retries are part of the design

## Live coding

Create a `RedisKatas.Atomicity` module that:

1. shows a race condition with a naive read-modify-write flow
2. fixes it with `WATCH` and `MULTI`
3. retries the transaction when another client wins first

A good example is a limited inventory counter or a points balance.

## Validation

- the race condition can be reproduced
- the corrected version prevents lost updates
- tests prove conflict handling and retry behavior

## Failure modes and tradeoffs

- optimistic locking can fail under contention and require retries
- transactions do not magically solve poor data models
- complex workflows may be cleaner in Lua

## Stretch goal

Compare the transaction implementation with a Lua script for the same use case.
