# Exercise 05: Lua and Server-Side Logic

## Objective

Move multi-step logic into Redis atomically with Lua scripts.

## Technical explanation

This kata should cover:

- why Lua can help
- atomic script execution
- parameter passing
- readability and maintenance tradeoffs
- when scripts are a better fit than transactions

## Live coding

Implement a script such as:

1. a rate limiter
2. a stock decrement operation
3. a guarded state transition

## Validation

- the script produces the expected state changes
- the workflow is atomic
- tests cover success and failure paths

## Stretch goal

Benchmark the script against an equivalent multi-command approach.

## Notes

Status: placeholder kata to be expanded.
