# Exercise 06: Persistence and Durability

## Objective

Learn what survives a restart in Redis and what configuration choices change that behavior.

## Prerequisites

- Redis is running in Docker
- you can inspect the Redis configuration

## Technical explanation

This kata should cover:

- the difference between in-memory behavior and persisted state
- RDB snapshots
- AOF
- performance and durability tradeoffs
- what guarantees Redis does and does not make

## Live coding

Create a `RedisKatas.Persistence` module or script set that:

1. writes sample data
2. inspects persistence settings
3. restarts Redis
4. checks what data remains

## Validation

- the persistence mode is visible from commands or configuration
- restart behavior is recorded clearly
- the exercise explains why the observed result happened

## Failure modes and tradeoffs

- stronger durability often costs more write overhead
- snapshots may lose recent writes
- not every tutorial environment matches production persistence settings

## Stretch goal

Run the same data flow under different Redis persistence options and compare outcomes.
