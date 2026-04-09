# Exercise 02: Data Structures

[← Fundamentals](01-fundamentals.md) | [Next: Modeling →](03-modeling.md)

## Objective

Learn the main Redis data structures and choose them based on behavior, not habit.

## Prerequisites

- Redis is running through Docker Compose
- your backend dependencies are installed (Elixir or Node.js)
- you are comfortable with the fundamentals kata

## Technical explanation

This kata introduces the most common Redis structures:

### Strings

Simple values and counters. Already covered in Exercise 01 with `SET`, `GET`, `INCR`, `DECR`.

### Lists

Ordered sequences ideal for queues and stacks:

- `LPUSH key value [value ...]` — push to the head (left)
- `RPUSH key value [value ...]` — push to the tail (right)
- `LPOP key` — remove and return the head element
- `RPOP key` — remove and return the tail element
- `LRANGE key start stop` — return a range of elements (0-indexed; use `0 -1` for all)
- `LLEN key` — return the length of the list

Use `LPUSH` + `RPOP` for FIFO queues, or `LPUSH` + `LPOP` for LIFO stacks.

### Sets

Unordered collections with uniqueness guarantees:

- `SADD key member [member ...]` — add one or more members; duplicates are ignored
- `SMEMBERS key` — return all members (unordered)
- `SISMEMBER key member` — check if a member exists (returns `1` or `0`)
- `SCARD key` — return the number of members
- `SREM key member [member ...]` — remove one or more members
- `SUNION key [key ...]` — return the union of multiple sets
- `SINTER key [key ...]` — return the intersection of multiple sets

### Sorted sets

Like sets, but each member has a floating-point score for ordering:

- `ZADD key score member [score member ...]` — add members with scores
- `ZRANGE key start stop` — return members sorted by score (ascending)
- `ZREVRANGE key start stop` — return members sorted by score (descending)
- `ZREVRANGE key start stop WITHSCORES` — include scores in the output (interleaved as `[member, score, ...]`)
- `ZRANGEBYSCORE key min max` — return members with scores in a range
- `ZCARD key` — return the number of members
- `ZSCORE key member` — return the score of a specific member
- `ZREM key member` — remove a member

### Hashes

Field-value maps stored under a single key, like a lightweight object:

- `HSET key field value [field value ...]` — set one or more fields
- `HGET key field` — get a single field value
- `HGETALL key` — return all fields and values (interleaved as `[field, value, ...]`)
- `HDEL key field [field ...]` — delete one or more fields
- `HEXISTS key field` — check if a field exists
- `HINCRBY key field increment` — atomically increment a numeric field

### Streams (preview)

Streams are another core data type (since Redis 5) covered in detail in Exercise 08. A stream is an append-only log where each entry has an auto-generated ID and field-value pairs, making it ideal for event sourcing and message processing. Key commands: `XADD`, `XREAD`, `XRANGE`, `XLEN`.

The goal is not only to know the commands, but to understand what each structure makes easy and what each structure makes awkward.

## Live coding

Both backends expose a data structures module with operations for each structure. Use the live playground to run each demo against the backend:

1. **Queue with a list** — push jobs and read them back in order
2. **Unique members with a set** — add duplicates and watch them collapse
3. **Ranking with a sorted set** — attach scores and read the leaderboard with `WITHSCORES`

Each demo calls the backend, which executes the Redis commands and returns real output.

### Elixir

```elixir
# Lists (queue)
RedisKatas.DataStructures.push_recent_job("jobs", "job-1")
RedisKatas.DataStructures.push_recent_job("jobs", "job-2")
RedisKatas.DataStructures.list_jobs("jobs")

# Sets (unique tags)
RedisKatas.DataStructures.add_tag("tags", "redis")
RedisKatas.DataStructures.add_tag("tags", "redis")   # duplicate ignored
RedisKatas.DataStructures.list_tags("tags")

# Sorted sets (leaderboard)
RedisKatas.DataStructures.record_score("leaderboard", "alice", 10)
RedisKatas.DataStructures.record_score("leaderboard", "bob", 20)
RedisKatas.DataStructures.top_scores("leaderboard", 5)

# Hashes (profile)
RedisKatas.DataStructures.profile_put("user:42", %{name: "Rajesh", role: "student"})
RedisKatas.DataStructures.profile_get("user:42", "name")
RedisKatas.DataStructures.profile_all("user:42")
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as ds from "./src/data-structures.js";

// Lists (queue)
await ds.pushRecentJob("jobs", "job-1");
await ds.pushRecentJob("jobs", "job-2");
await ds.listJobs("jobs");

// Sets (unique tags)
await ds.addTag("tags", "redis");
await ds.addTag("tags", "redis");   // duplicate ignored
await ds.listTags("tags");

// Sorted sets (leaderboard)
await ds.recordScore("leaderboard", "alice", 10);
await ds.recordScore("leaderboard", "bob", 20);
await ds.topScores("leaderboard", 5);

// Hashes (profile)
await ds.profilePut("user:42", { name: "Rajesh", role: "student" });
await ds.profileGet("user:42", "name");
await ds.profileAll("user:42");
```

### Python

```python
from src import data_structures as ds

# Lists (queue)
ds.push_recent_job("jobs", "job-1")
ds.push_recent_job("jobs", "job-2")
ds.list_jobs("jobs")

# Sets (unique tags)
ds.add_tag("tags", "redis")
ds.add_tag("tags", "redis")   # duplicate ignored
ds.list_tags("tags")

# Sorted sets (leaderboard)
ds.record_score("leaderboard", "alice", 10)
ds.record_score("leaderboard", "bob", 20)
ds.top_scores("leaderboard", 5)

# Hashes (profile)
ds.profile_put("user:42", {"name": "Rajesh", "role": "student"})
ds.profile_get("user:42", "name")
ds.profile_all("user:42")
```

## Validation

- queues preserve insertion order as expected
- sets ignore duplicates and `SCARD` reflects the true count
- sorted sets return ranked items correctly; `WITHSCORES` interleaves scores with members
- hashes store and retrieve named fields cleanly

## Failure modes and tradeoffs

- lists are simple but not ideal for ranking or random access by value
- sets give uniqueness but not ordering; iteration order is not guaranteed
- sorted sets are powerful but scores need clear meaning; ties are broken by **byte-wise** comparison of the member string (not locale-aware "alphabetical"), so case and Unicode matter
- hashes are convenient but do not replace relational joins or nested structures
- all structures share the same key namespace; a list and a hash cannot use the same key name

## Stretch goal

Build a small comparison table in the kata notes showing why each data structure was chosen for its example.

---

[← Fundamentals](01-fundamentals.md) | [Next: Modeling →](03-modeling.md)
