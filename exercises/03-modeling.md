# Exercise 03: Modeling

## Objective

Learn how to model application data intentionally with Redis.

## Technical explanation

This kata should cover:

- key naming strategy
- denormalization
- TTL-aware modeling
- secondary indexes with sets or sorted sets
- modeling tradeoffs versus relational storage

## Live coding

Model a small feature such as:

1. user sessions
2. shopping carts
3. a leaderboard
4. expiring temporary data

## Validation

- keys are predictable and discoverable
- lookups stay efficient
- the model supports the required read and write paths

## Stretch goal

Compare the Redis model with a PostgreSQL representation of the same feature.

## Notes

Status: placeholder kata to be expanded.
