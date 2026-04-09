# Exercise 07: Caching Patterns

[← Persistence and Durability](06-persistence-and-durability.md) | [Next: Pub/Sub and Streams →](08-pub-sub-and-streams.md)

## Objective

Use Redis as a cache and coordination layer while keeping shared data consistent.

## Prerequisites

- you understand TTLs
- you are comfortable with the fundamentals and modeling katas

## Technical explanation

This kata covers:

- **cache-aside** — the application checks Redis first and falls back to the source of truth on a miss
- **write-through** — every write updates both the cache and the source atomically
- **write-behind** — writes go to the cache first and are flushed to the source asynchronously
- invalidation strategies and stale data risks
- choosing TTLs that balance freshness against load
- why a cache is not the same thing as durable storage

## Live coding

Both backends implement a cache-aside pattern with a stubbed data source (no PostgreSQL required). Use the live playground demos:

1. **Cache miss** — `GET` returns nil, the backend fetches from the source, and populates the cache with a 60-second TTL
2. **Cache hit** — the second read returns directly from Redis without touching the source

### Elixir

```elixir
RedisKatas.Caching.fetch_user(42)
# => {:ok, %{source: :origin, value: %{id: 42, name: "Rajesh", role: "student"}}}

RedisKatas.Caching.fetch_user(42)
# => {:ok, %{source: :cache, value: ...}}

RedisKatas.Caching.invalidate_user(42)
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as caching from "./src/caching.js";
await caching.cacheGet("cache:user:42");
// => null (miss)

caching.sourceUser(42);
// => { id: 42, name: "Rajesh", role: "student" }

await caching.cacheSet("cache:user:42", JSON.stringify(caching.sourceUser(42)), 60);
await caching.cacheGet("cache:user:42");
// => '{"id":42,"name":"Rajesh","role":"student"}' (hit)

await caching.cacheInvalidate("cache:user:42");
```

### Python

```python
from src import caching

caching.fetch_user(42)
# => {'source': 'origin', 'value': {'id': 42, 'name': 'Rajesh', 'role': 'student'}}

caching.fetch_user(42)
# => {'source': 'cache', 'value': {...}}

caching.invalidate_user(42)
```

The stubbed source function (`sourceUser` / `source_user`) simulates a database lookup. In production, this would be a PostgreSQL query or an API call.

## Validation

- cache hits and misses are easy to observe through the `source` field in the response
- stale data behavior is demonstrated explicitly
- invalidation removes the cached entry so the next read goes to the source

## Failure modes and tradeoffs

- stale reads are part of the design problem, not a bug
- TTLs that are too long serve outdated data; TTLs that are too short defeat the purpose of caching
- invalidation logic is often where bugs hide, especially under concurrent writes
- cache stampede: many clients miss at the same time and overwhelm the source. The standard mitigation is **single-flight** using `SET NX` (the same primitive from kata 10): the first miss claims a short-lived rebuild lock, fetches from the source, populates the cache, and releases. Other clients observe the lock and either wait briefly or serve a slightly stale value:

  ```
  GET cache:user:42                                  # miss
  SET cache:user:42:lock <token> NX EX 5             # first client wins
  # ... fetch from source, SET cache:user:42 ...
  DEL cache:user:42:lock                             # release
  ```

  Other patterns: probabilistic early expiration (refresh before TTL with rising probability) and request coalescing in the application layer

## Stretch goal

Add instrumentation to count cache hits, misses, and refreshes.

---

[← Persistence and Durability](06-persistence-and-durability.md) | [Next: Pub/Sub and Streams →](08-pub-sub-and-streams.md)
