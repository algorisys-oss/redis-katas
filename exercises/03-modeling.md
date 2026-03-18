# Exercise 03: Modeling

## Objective

Model application data intentionally in Redis using predictable keys and access patterns.

## Prerequisites

- you understand the core Redis data structures
- you can set and retrieve data from Elixir

## Technical explanation

Redis modeling is driven by access patterns. This kata teaches:

- naming keys consistently using a `namespace:id` convention
- grouping related keys logically
- denormalizing for speed
- building secondary indexes with sets and sorted sets
- using TTLs as part of the model when data is naturally temporary
- discovering keys safely with `SCAN` instead of `KEYS`

## Live coding

The `RedisKatas.Modeling` module implements a session model with secondary indexes. Use the live playground demos to run each scenario against the backend:

1. **Session model** — store a session hash, index it by user, and set a TTL
2. **Cart lookup** — model a shopping cart as a hash keyed by user

Available operations in `iex`:

```elixir
RedisKatas.Modeling.store_session("abc", %{"user_id" => "42", "status" => "active"}, 3600)
RedisKatas.Modeling.fetch_session("abc")
RedisKatas.Modeling.fetch_user_sessions("42")
RedisKatas.Modeling.session_ttl("abc")
RedisKatas.Modeling.delete_session("abc", "42")
```

Key naming convention used:

- `session:<id>` hash for session fields
- `user-sessions:<user-id>` set for lookups
- TTL on the session record

## Validation

- keys are easy to inspect and reason about
- the read path does not require ad hoc scans
- updates keep related structures in sync

## Failure modes and tradeoffs

- denormalization makes reads easier but updates more complex
- TTL-based models need a cleanup strategy for secondary indexes; when a session hash expires, its entry in the `user-sessions` set becomes stale
- key naming must stay stable across exercises
- `KEYS pattern` blocks Redis for the entire scan; use `SCAN` for key discovery in any non-trivial dataset

## Stretch goal

Document how the same feature would coordinate PostgreSQL-backed shared data with Redis indexes or caches, and identify the consistency risks.
