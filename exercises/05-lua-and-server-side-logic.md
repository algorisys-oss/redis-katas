# Exercise 05: Lua and Server-Side Logic

## Objective

Move multi-step logic into Redis so a workflow runs atomically on the server side.

## Prerequisites

- you understand why multi-command flows can race
- you are comfortable with the transactions kata

## Technical explanation

This kata should explain:

- how Redis executes Lua scripts atomically
- when scripts are simpler than repeated round-trips
- how keys and arguments are passed into a script
- why scripts are powerful but must stay understandable

## Live coding

Create a `RedisKatas.Lua` module with at least one complete script, such as:

1. a rate limiter
2. a stock decrement workflow
3. a guarded state transition

For a rate limiter example:

- increment a counter
- apply a TTL on first use
- reject requests after the limit is reached

## Validation

- one script call performs the whole operation
- race conditions disappear for the covered workflow
- tests cover success, rejection, and TTL behavior

## Failure modes and tradeoffs

- scripts can become hard to maintain if they grow too large
- debugging is harder than plain Elixir logic
- server-side logic should stay focused and well documented

## Stretch goal

Benchmark the Lua implementation against a multi-command client implementation.
