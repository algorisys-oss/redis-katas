# Exercise 03: Modeling

## Objective

Model application data intentionally in Redis using predictable keys and access patterns.

## Prerequisites

- you understand the core Redis data structures
- you can set and retrieve data from Elixir

## Technical explanation

Redis modeling is driven by access patterns. This kata should teach:

- naming keys consistently
- grouping related keys logically
- denormalizing for speed
- building secondary indexes with sets and sorted sets
- using TTLs as part of the model when data is naturally temporary

## Live coding

Create a `RedisKatas.Modeling` module for one small feature, such as sessions, carts, or a leaderboard. Include:

1. a key naming convention
2. a primary record representation
3. at least one supporting index
4. one read path and one write path

Example session model:

- `session:<id>` hash for session fields
- `user-sessions:<user-id>` set for lookups
- TTL on the session record

## Validation

- keys are easy to inspect and reason about
- the read path does not require ad hoc scans
- updates keep related structures in sync

## Failure modes and tradeoffs

- denormalization makes reads easier but updates more complex
- TTL-based models need a cleanup strategy for secondary indexes
- key naming must stay stable across exercises

## Stretch goal

Document how the same feature would coordinate PostgreSQL-backed shared data with Redis indexes or caches, and identify the consistency risks.
