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
- lists for queue-like operations with `LPUSH`, `RPUSH`, `LPOP`, `LRANGE`
- sets for uniqueness with `SADD`, `SMEMBERS`, `SISMEMBER`
- sorted sets for ranking and time-ordered work with `ZADD`, `ZRANGE`, `ZREVRANGE`
- hashes for compact field storage with `HSET`, `HGET`, `HGETALL`

Streams are another core data type (since Redis 5) covered in detail in Exercise 08. They are worth knowing about here: a stream is an append-only log where each entry has an auto-generated ID and a set of field-value pairs, making it ideal for event sourcing and message processing.

The goal is not only to know the commands, but to understand what each structure makes easy and what each structure makes awkward.

## Live coding

The `RedisKatas.DataStructures` module exposes operations for each structure. Use the live playground to run each demo against the backend:

1. **Queue with a list** — push jobs and read them back in order
2. **Unique members with a set** — add duplicates and watch them collapse
3. **Ranking with a sorted set** — attach scores and read the leaderboard

Each demo calls the Elixir backend, which executes the Redis commands and returns real output.

Suggested mini-features to explore in `iex`:

- a recent jobs queue using `RedisKatas.DataStructures.push_recent_job/2` and `list_jobs/1`
- a unique tags set using `add_tag/2` and `list_tags/1`
- a leaderboard using `record_score/3` and `top_scores/2`
- a user profile hash using `profile_put/2` and `profile_get/2`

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
