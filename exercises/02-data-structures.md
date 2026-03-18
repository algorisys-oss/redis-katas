# Exercise 02: Data Structures

## Objective

Learn the main Redis data structures and choose them based on behavior, not habit.

## Prerequisites

- Redis is running through Docker Compose
- the Elixir app dependencies are installed
- you are comfortable with the fundamentals kata

## Technical explanation

This kata introduces the most common Redis structures:

- strings for simple values and counters
- lists for queue-like operations
- sets for uniqueness
- sorted sets for ranking and time-ordered work
- hashes for compact field storage

The goal is not only to know the commands, but to understand what each structure makes easy and what each structure makes awkward.

## Live coding

Create a `RedisKatas.DataStructures` module that demonstrates:

1. `LPUSH`, `RPUSH`, `LPOP`, and `LRANGE` for a simple queue
2. `SADD`, `SMEMBERS`, and `SISMEMBER` for uniqueness
3. `ZADD`, `ZRANGE`, and `ZREVRANGE` for ranking
4. `HSET`, `HGET`, and `HGETALL` for object-like storage

Suggested mini-features:

- a recent jobs queue
- a unique tags set
- a leaderboard
- a user profile hash

## Validation

- queues preserve order as expected
- sets ignore duplicates
- sorted sets return ranked items correctly
- hashes store and retrieve named fields cleanly

## Failure modes and tradeoffs

- lists are simple, but not ideal for ranking
- sets give uniqueness, but not ordering
- sorted sets are powerful, but scores need clear meaning
- hashes are convenient, but do not replace relational joins

## Stretch goal

Build a small comparison table in the kata notes showing why each data structure was chosen for its example.
