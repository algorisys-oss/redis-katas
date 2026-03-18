# Exercise 16: Capstone Scenarios

## Objective

Combine multiple Redis techniques into realistic, production-shaped exercises.

## Prerequisites

- you completed the earlier data structure, concurrency, and failure katas
- you are ready to combine multiple tradeoffs in one design

## Technical explanation

This kata should bring together topics such as:

- queues or streams
- caching
- locking
- retries and idempotency
- observability

## Live coding

Implement at least one capstone, such as:

1. a job queue with retries
2. a leaderboard with live updates
3. a cache-plus-database consistency workflow
4. a distributed lock protected operation

For each capstone, include:

- the Redis structures used
- the Elixir modules involved
- the expected failure modes
- a validation or test strategy

## Validation

- the capstone uses multiple Redis ideas coherently
- the exercise includes both happy path and failure analysis
- the implementation is testable or directly observable

## Failure modes and tradeoffs

- realistic systems combine failure modes from multiple simpler katas
- correctness and operational simplicity often compete
- documentation matters as much as code at this stage

## Stretch goal

Implement a second capstone that emphasizes a different Redis feature set.
