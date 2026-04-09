# Exercise 03: Modeling

[← Data Structures](02-data-structures.md) | [Next: Atomicity and Transactions →](04-atomicity-and-transactions.md)

## Objective

Model application data intentionally in Redis using predictable keys and access patterns.

## Prerequisites

- you understand the core Redis data structures
- you can set and retrieve data from application code

## Technical explanation

Redis modeling is driven by access patterns. This kata teaches:

- naming keys consistently using a `namespace:id` convention
- grouping related keys logically
- denormalizing for speed
- building secondary indexes with sets and sorted sets
- using TTLs as part of the model when data is naturally temporary
- discovering keys safely with `SCAN` instead of `KEYS`

### Key commands used

- `HSET key field value [field value ...]` — store session fields
- `HGETALL key` — read all fields back
- `SADD key member` — add a session ID to a user's index set
- `SMEMBERS key` — list all session IDs for a user
- `SREM key member` — remove a session ID from the index when deleting
- `EXPIRE key seconds` — set a TTL on the session hash
- `TTL key` — inspect remaining time to live
- `DEL key` — delete a session hash

### Modeling pattern: session with secondary index

The write path performs three operations:

1. `HSET session:<id> user_id 42 status active` — store the session record
2. `SADD user-sessions:<user_id> session:<id>` — index the session under the user
3. `EXPIRE session:<id> 3600` — auto-expire the session

The read path:

- By session: `HGETALL session:<id>`
- By user: `SMEMBERS user-sessions:<user_id>` then `HGETALL` each

The delete path must clean up both structures:

1. `DEL session:<id>` — remove the hash
2. `SREM user-sessions:<user_id> session:<id>` — remove from the index

## Live coding

Both backends implement this pattern in a modeling module. Use the live playground demos:

1. **Session model** — store a session hash, index it by user, and set a TTL
2. **Cart lookup** — model a shopping cart as a hash keyed by user

### Elixir

```elixir
RedisKatas.Modeling.store_session("abc", %{user_id: "42", status: "active"}, 3600)
RedisKatas.Modeling.fetch_session("abc")
RedisKatas.Modeling.fetch_user_sessions("42")
RedisKatas.Modeling.session_ttl("abc")
RedisKatas.Modeling.delete_session("abc", "42")
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as modeling from "./src/modeling.js";
await modeling.storeSession("abc", "42", "active", 3600);
await modeling.fetchSession("abc");
await modeling.userSessions("42");
await modeling.sessionTtl("abc");
await modeling.deleteSession("abc", "42");
```

### Python

```python
from src import modeling

modeling.store_session("abc", "42", "active", 3600)
modeling.fetch_session("abc")
modeling.user_sessions("42")
modeling.session_ttl("abc")
modeling.delete_session("abc", "42")
```

## Validation

- keys are easy to inspect and reason about
- the read path does not require ad hoc scans
- updates keep related structures in sync (`DEL` + `SREM` together)

## Failure modes and tradeoffs

- denormalization makes reads easier but updates more complex — deleting a session requires both `DEL` and `SREM`
- TTL-based models need a cleanup strategy for secondary indexes; when a session hash expires, its entry in the `user-sessions` set becomes stale because `EXPIRE` does not cascade to other keys. Three common mitigations:
  1. **Lazy cleanup on read** — when iterating `SMEMBERS user-sessions:42`, call `EXISTS` on each session and `SREM` the missing ones
  2. **Sorted set by expiry** — store sessions in a `ZADD user-sessions:42 <expiry-epoch> session:abc` and periodically `ZREMRANGEBYSCORE` entries whose score is in the past
  3. **Keyspace notifications** — enable `notify-keyspace-events Ex` and subscribe to `__keyevent@0__:expired` to react to expirations (note: notifications are best-effort and lost if no subscriber is listening — see Pub/Sub kata)
- key naming must stay stable across exercises
- `KEYS pattern` blocks Redis for the entire scan; use `SCAN` for key discovery in any non-trivial dataset

## Stretch goal

Document how the same feature would coordinate PostgreSQL-backed shared data with Redis indexes or caches, and identify the consistency risks.

---

[← Data Structures](02-data-structures.md) | [Next: Atomicity and Transactions →](04-atomicity-and-transactions.md)
