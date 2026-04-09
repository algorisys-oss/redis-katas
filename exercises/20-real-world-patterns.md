# Exercise 20: Real-World Patterns

[← Modules and Extensions](19-modules-and-extensions.md)

## Objective

Apply Redis to five production scenarios that appear in almost every web application. Each pattern is small enough to implement in 10 minutes but deep enough to expose the design tradeoffs you will face in production.

## Prerequisites

- you have completed the core data structure katas (01–09)
- you are comfortable with TTLs, Lua scripting, and sorted sets

## Pattern A: Login Attempt Tracker and Account Lockout

### The problem

A brute-force attacker tries thousands of passwords against a single account. You need to:

1. Count failed login attempts per user within a time window
2. Lock the account after N failures
3. Automatically unlock after a cooldown period
4. Reset the counter on successful login

### Redis commands used

- `INCR login-fail:{user_id}` — atomically count each failure
- `EXPIRE login-fail:{user_id} 600` — auto-reset the counter after 10 minutes (the observation window)
- `GET login-fail:{user_id}` — check the current count before deciding whether to lock
- `SET account-locked:{user_id} 1 EX 900` — lock the account for 15 minutes
- `EXISTS account-locked:{user_id}` — check if locked before allowing a login attempt
- `DEL login-fail:{user_id}` — reset on successful login

### Worked walkthrough

```bash
docker exec -it redis-katas-redis redis-cli

# simulate 5 failed logins
127.0.0.1:6379> INCR login-fail:user-42
(integer) 1
127.0.0.1:6379> EXPIRE login-fail:user-42 600
(integer) 1
127.0.0.1:6379> INCR login-fail:user-42
(integer) 2
127.0.0.1:6379> INCR login-fail:user-42
(integer) 3
127.0.0.1:6379> INCR login-fail:user-42
(integer) 4
127.0.0.1:6379> INCR login-fail:user-42
(integer) 5

# threshold reached — lock the account
127.0.0.1:6379> SET account-locked:user-42 1 EX 900
OK

# subsequent login attempt checks lock first
127.0.0.1:6379> EXISTS account-locked:user-42
(integer) 1
# => reject without even checking password

# on successful login (after lockout expires)
127.0.0.1:6379> DEL login-fail:user-42
(integer) 1
127.0.0.1:6379> EXISTS account-locked:user-42
(integer) 0
```

### As a Lua script (atomic check-and-lock)

This script increments the failure counter, sets the TTL on first failure, and auto-locks at the threshold — all atomically:

```lua
local fails = redis.call('INCR', KEYS[1])
if fails == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
if fails >= tonumber(ARGV[1]) then
  redis.call('SET', KEYS[2], '1', 'EX', ARGV[3])
end
local locked = redis.call('EXISTS', KEYS[2])
return {fails, locked}
```

Called as: `EVAL script 2 login-fail:user-42 account-locked:user-42 5 600 900`
- `KEYS[1]` = failure counter, `KEYS[2]` = lock key
- `ARGV[1]` = max attempts (5), `ARGV[2]` = counter TTL (600s), `ARGV[3]` = lockout TTL (900s)

### Why this structure

- **TTL as a self-cleaning state machine**: no cron job or sweeper needed — Redis expires the counter and the lockout automatically
- **INCR is atomic**: no race between "read the count" and "increment" even under concurrent requests
- **Lua atomicity**: the check-and-lock cannot race; there is no window where attempt 5 and attempt 6 both see count=4

### When NOT to use this

- If you need audit logs of every failed attempt (who, when, from where), write to a database or append to a stream (`XADD`) in addition to the counter
- If the lockout policy is complex (exponential backoff, IP + user combination), the Lua script grows fast — consider application-level logic with Redis only as the counter backend
- `INCR` + `EXPIRE` creates a fixed window; if you need a sliding window, see Pattern B

## Pattern B: Sliding Window Rate Limiter

### The problem

The fixed-window rate limiter from kata 05 has a boundary problem: a user can send 100 requests at 0:59 and 100 more at 1:01. Both pass a "100 per minute" check, but 200 requests hit the server in 2 seconds.

A **sliding window** counts requests within a rolling time range, eliminating the boundary spike.

### Redis commands used

- `ZADD rate:{client_id} {now_ms} {request_id}` — record each request with its timestamp as the score
- `ZREMRANGEBYSCORE rate:{client_id} 0 {now_ms - window_ms}` — prune entries older than the window
- `ZCARD rate:{client_id}` — count remaining entries = requests in the current window
- `EXPIRE rate:{client_id} {window_seconds}` — auto-cleanup if the client disappears

### As a Lua script

```lua
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local request_id = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  return {0, count}
end
redis.call('ZADD', key, now, request_id)
redis.call('EXPIRE', key, math.ceil(window / 1000))
return {1, count + 1}
```

Called as: `EVAL script 1 rate:api:user-42 1710000000000 60000 100 req-abc-123`
- window is in milliseconds (60000 = 1 minute)
- returns `{allowed (0/1), current_count}`

### Worked walkthrough

```bash
docker exec -it redis-katas-redis redis-cli

# add 3 requests in the last minute
127.0.0.1:6379> ZADD rate:api:user-42 1710000050000 req-1
(integer) 1
127.0.0.1:6379> ZADD rate:api:user-42 1710000055000 req-2
(integer) 1
127.0.0.1:6379> ZADD rate:api:user-42 1710000059000 req-3
(integer) 1

# prune anything older than 1 minute ago
127.0.0.1:6379> ZREMRANGEBYSCORE rate:api:user-42 0 1710000000000
(integer) 0

# count requests in the window
127.0.0.1:6379> ZCARD rate:api:user-42
(integer) 3

# inspect the window contents
127.0.0.1:6379> ZRANGE rate:api:user-42 0 -1 WITHSCORES
1) "req-1"
2) "1710000050000"
3) "req-2"
4) "1710000055000"
5) "req-3"
6) "1710000059000"
```

### Why this structure

- **No boundary spikes**: unlike a fixed window that resets at minute boundaries, every request is judged against the exact last N milliseconds
- **Self-cleaning**: `ZREMRANGEBYSCORE` prunes on every check; `EXPIRE` catches abandoned keys
- **Memory**: each entry is a sorted-set member (~64 bytes), so 100 requests/user ≈ 6.4 KB. At 100K users, that's ~640 MB — fine for most setups, but monitor it

### When NOT to use this

- For very high throughput APIs (>10K req/sec per key), the sorted set membership grows fast. Consider a token-bucket or leaky-bucket algorithm with a simpler counter
- If approximate counting is acceptable, a fixed-window counter (kata 05) is cheaper and simpler

## Pattern C: Real-Time Counters Dashboard

### The problem

You want a live dashboard showing:
1. Page views today (exact count)
2. Unique visitors today (approximate, memory-efficient)
3. Users active in the last 5 minutes (bitmap for fast bitwise queries)

### Redis commands used

- `INCR pageview:{page}:{date}` — exact page view counter
- `PFADD uv:{page}:{date} {user_id}` — HyperLogLog for unique visitors (~12 KB per key)
- `SETBIT online:{minute_bucket} {user_id}` — mark user as active
- `BITCOUNT online:{minute_bucket}` — count active users in a minute
- `BITOP OR online:last-5-min online:min-1 online:min-2 online:min-3 online:min-4 online:min-5` — union across 5 minutes

### Worked walkthrough

```bash
docker exec -it redis-katas-redis redis-cli

# page views (exact)
127.0.0.1:6379> INCR pageview:home:2024-01-15
(integer) 1
127.0.0.1:6379> INCR pageview:home:2024-01-15
(integer) 2
127.0.0.1:6379> INCR pageview:home:2024-01-15
(integer) 3

# unique visitors (approximate, ~0.81% error)
127.0.0.1:6379> PFADD uv:home:2024-01-15 user-1 user-2 user-3 user-1
(integer) 1
127.0.0.1:6379> PFCOUNT uv:home:2024-01-15
(integer) 3

# active users right now (bitmap — user IDs as bit offsets)
127.0.0.1:6379> SETBIT online:min-1 42 1
(integer) 0
127.0.0.1:6379> SETBIT online:min-1 99 1
(integer) 0
127.0.0.1:6379> SETBIT online:min-2 42 1
(integer) 0
127.0.0.1:6379> SETBIT online:min-2 200 1
(integer) 0

# users active in at least one of the last 2 minutes
127.0.0.1:6379> BITOP OR online:last-2 online:min-1 online:min-2
(integer) 26
127.0.0.1:6379> BITCOUNT online:last-2
(integer) 3
```

### The dashboard read — one pipeline

```
PIPELINE:
  GET pageview:home:2024-01-15          → 3 views
  PFCOUNT uv:home:2024-01-15           → 3 unique visitors
  BITOP OR online:5m min-1 min-2 min-3 min-4 min-5
  BITCOUNT online:5m                    → active users
```

Four commands, one round-trip, sub-millisecond response.

### Why this structure

- **Choose the cheapest structure for each question**: exact counts need `INCR` (8 bytes); unique counts use HyperLogLog (~12 KB regardless of cardinality); presence uses bitmaps (1 bit per user)
- **Pipeline the dashboard read**: all four metrics in a single round-trip
- **Date-keyed counters**: `pageview:home:2024-01-15` auto-partitions by day with no explicit rotation; set an `EXPIRE` equal to your retention period

### When NOT to use this

- Bitmaps waste space if user IDs are sparse and large (user ID 10,000,000 = 1.2 MB per minute bucket). Use a set or HyperLogLog instead
- If you need drill-down analytics (page views by country, by referrer), Redis counters become unwieldy — use a proper analytics database and Redis only for the "live right now" metrics

## Pattern D: Feature Flags with Percentage Rollout

### The problem

You want to:
1. Toggle features per user (opt-in beta testing)
2. Roll out to a percentage of all users
3. Disable a feature globally in an emergency
4. No deploys, no restarts — just a Redis key change

### Redis commands used

- `SET feature:{name}:enabled 1` / `SET feature:{name}:enabled 0` — global kill switch
- `SADD feature:{name}:users {user_id}` — explicit opt-in list
- `SISMEMBER feature:{name}:users {user_id}` — check if user is in the opt-in list
- `SET feature:{name}:percent 25` — percentage rollout (25% of users)
- `GET feature:{name}:percent` — read the rollout percentage

### How percentage rollout works

```python
# pseudocode — runs in your application, not Redis
percent = int(redis.get("feature:dark-mode:percent") or 0)
bucket = hash(user_id) % 100  # deterministic: same user always gets the same bucket
enabled = bucket < percent
```

This is deterministic — user 42 is always in bucket `hash(42) % 100`. Raising the percentage from 25 to 50 adds users; it never removes users who were already in. This is important for consistent user experience.

### Worked walkthrough

```bash
docker exec -it redis-katas-redis redis-cli

# global enable
127.0.0.1:6379> SET feature:dark-mode:enabled 1
OK

# opt-in specific users (beta testers)
127.0.0.1:6379> SADD feature:dark-mode:users user-42 user-99
(integer) 2

# check if user-42 is in the beta
127.0.0.1:6379> SISMEMBER feature:dark-mode:users user-42
(integer) 1

# set 25% rollout
127.0.0.1:6379> SET feature:dark-mode:percent 25
OK

# emergency kill switch
127.0.0.1:6379> SET feature:dark-mode:enabled 0
OK
```

### The check flow (application pseudocode)

```
1. GET feature:{name}:enabled
   → if "0" or nil: feature is OFF for everyone, stop here
2. SISMEMBER feature:{name}:users {user_id}
   → if 1: feature is ON (explicit opt-in), stop here
3. GET feature:{name}:percent
   → if hash(user_id) % 100 < percent: feature is ON
   → else: feature is OFF
```

This is 2-3 Redis calls, but they pipeline into a single round-trip.

### Why this structure

- **Instant changes**: flipping a Redis key takes effect on the next request — no deploy, no restart, no config file
- **Layered logic**: kill switch > opt-in list > percentage rollout. Each layer is a different Redis type chosen for its strengths (string for flags, set for membership, string for percentage)
- **Deterministic rollout**: using `hash(user_id) % 100` means the same user always gets the same answer for the same percentage — no flickering

### When NOT to use this

- If you need audit trails (who changed what flag, when, why), add a stream or database log alongside the Redis keys
- If you need complex targeting rules (users in region X with plan Y), you need a feature-flag service (LaunchDarkly, Unleash) — Redis is the storage layer, not the rules engine
- Always cache the flag check in local memory (per-request or short TTL) to avoid hammering Redis on every page load

## Pattern E: Autocomplete with Sorted Set Lexicographic Ranges

### The problem

A search box needs to suggest completions as the user types. The suggestions must:

1. Update in real time (new products, new users appear immediately)
2. Return results in < 5ms
3. Support prefix matching ("red" → "redis", "redlock", "redshift")

### Redis commands used

- `ZADD autocomplete 0 {term}` — all scores are 0 (we care about lex order, not score)
- `ZRANGEBYLEX autocomplete "[{prefix}" "[{prefix}\xff"` — return all terms that start with the prefix
- `ZRANGEBYLEX autocomplete "[{prefix}" "[{prefix}\xff" LIMIT 0 10` — cap results
- `ZREM autocomplete {term}` — remove a term
- `ZCARD autocomplete` — total terms in the index

### Worked walkthrough

```bash
docker exec -it redis-katas-redis redis-cli

# populate the index
127.0.0.1:6379> ZADD autocomplete 0 redis 0 redlock 0 redshift 0 react 0 remix 0 rust
(integer) 6

# autocomplete for "red"
127.0.0.1:6379> ZRANGEBYLEX autocomplete "[red" "[red\xff" LIMIT 0 10
1) "redis"
2) "redlock"
3) "redshift"

# autocomplete for "re"
127.0.0.1:6379> ZRANGEBYLEX autocomplete "[re" "[re\xff" LIMIT 0 10
1) "react"
2) "redis"
3) "redlock"
4) "redshift"
5) "remix"

# autocomplete for "ru"
127.0.0.1:6379> ZRANGEBYLEX autocomplete "[ru" "[ru\xff" LIMIT 0 10
1) "rust"

# add a new term — immediately available
127.0.0.1:6379> ZADD autocomplete 0 redux
(integer) 1

# "red" now includes "redux"
127.0.0.1:6379> ZRANGEBYLEX autocomplete "[red" "[red\xff" LIMIT 0 10
1) "redis"
2) "redlock"
3) "redshift"
4) "redux"
```

### Why this structure

- **Sub-millisecond reads**: `ZRANGEBYLEX` on a sorted set with thousands of terms is O(log N + M) where M is the result count
- **Real-time updates**: `ZADD` and `ZREM` take effect immediately — no reindexing
- **All scores are 0**: we exploit lex ordering, not score ordering. Redis sorts members lexicographically when scores are equal, and `ZRANGEBYLEX` queries against that ordering
- **`\xff` as the upper bound**: `\xff` is the highest single byte, so `"[red\xff"` matches everything starting with "red" and nothing beyond

### When NOT to use this

- **Case sensitivity**: lex ordering is byte-wise. "Redis" and "redis" are different entries. Normalize to lowercase before inserting
- **Large datasets (>1M terms)**: memory grows linearly. Consider RediSearch (`FT.SUGADD` / `FT.SUGGET`) from kata 19 for weighted, fuzzy autocomplete at scale
- **Weighted suggestions**: if popular terms should rank higher, you need scores — but then `ZRANGEBYLEX` no longer works. Use `ZRANGEBYSCORE` with a composite key, or use RediSearch
- **Multi-word / fuzzy matching**: "redi" should match "Redis" but ZRANGEBYLEX only does prefix matching. For fuzzy search, use RediSearch or application-side filtering

## Live coding

All three backends include a real-world patterns module. Use the live playground demos:

1. **Login tracker** — increment failures, check lockout, reset on success
2. **Sliding rate limiter** — add requests to a sorted set, prune, check count
3. **Counters dashboard** — pipeline page views, unique visitors, and active users
4. **Feature flags** — set a flag, check membership, read percentage
5. **Autocomplete** — populate terms, query prefixes, add new terms

### Elixir

```elixir
# Login tracker
RedisKatas.RealWorld.record_login_failure("user-42", 5, 600, 900)
# => {:ok, [3, 0]}  (3 failures, not locked yet)

RedisKatas.RealWorld.is_locked("user-42")
# => {:ok, false}

RedisKatas.RealWorld.reset_login_failures("user-42")
# => {:ok, 1}

# Sliding rate limiter
RedisKatas.RealWorld.sliding_rate_check("api:user-42", 60_000, 100, "req-1")
# => {:ok, [1, 1]}  (allowed, 1 request in window)

# Feature flags
RedisKatas.RealWorld.set_feature_flag("dark-mode", true)
RedisKatas.RealWorld.add_feature_user("dark-mode", "user-42")
RedisKatas.RealWorld.check_feature("dark-mode", "user-42")
# => {:ok, true}

# Autocomplete
RedisKatas.RealWorld.autocomplete_add("search", ["redis", "redlock", "react"])
RedisKatas.RealWorld.autocomplete_query("search", "red", 10)
# => {:ok, ["redis", "redlock"]}
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as rw from "./src/real-world.js";

// Login tracker
await rw.recordLoginFailure("user-42", 5, 600, 900);
// => [3, 0]  (failures, locked)

await rw.isLocked("user-42");
// => false

await rw.resetLoginFailures("user-42");

// Sliding rate limiter
await rw.slidingRateCheck("api:user-42", 60000, 100, "req-1");
// => { allowed: true, count: 1 }

// Feature flags
await rw.setFeatureFlag("dark-mode", true);
await rw.addFeatureUser("dark-mode", "user-42");
await rw.checkFeature("dark-mode", "user-42");
// => true

// Autocomplete
await rw.autocompleteAdd("search", ["redis", "redlock", "react"]);
await rw.autocompleteQuery("search", "red", 10);
// => ["redis", "redlock"]
```

### Python

```python
from src import real_world as rw

# Login tracker
rw.record_login_failure("user-42", 5, 600, 900)
# => [3, 0]

rw.is_locked("user-42")
# => False

rw.reset_login_failures("user-42")

# Sliding rate limiter
rw.sliding_rate_check("api:user-42", 60000, 100, "req-1")
# => {'allowed': True, 'count': 1}

# Feature flags
rw.set_feature_flag("dark-mode", True)
rw.add_feature_user("dark-mode", "user-42")
rw.check_feature("dark-mode", "user-42")
# => True

# Autocomplete
rw.autocomplete_add("search", ["redis", "redlock", "react"])
rw.autocomplete_query("search", "red", 10)
# => ['redis', 'redlock']
```

## Validation

- login failures increment correctly and lockout engages at the threshold
- the sliding window rate limiter rejects requests beyond the limit with no boundary spikes
- the counters dashboard returns all three metrics in a single pipeline
- feature flags respect the kill-switch → opt-in → percentage priority
- autocomplete returns only prefix-matching terms

## Failure modes and tradeoffs

- **Login tracker**: the observation window is fixed, not sliding. An attacker who spaces attempts exactly at window boundaries can double the effective limit. If this matters, use Pattern B's sorted-set approach for the failure counter too
- **Sliding rate limiter**: memory grows with request volume per window. If a single user sends 10,000 requests/minute, the sorted set holds 10,000 members. Cap with `ZREMRANGEBYRANK` to evict the oldest entries above a ceiling
- **Counters**: HyperLogLog has ~0.81% error. If exact unique counts matter, use a set (`SADD`) at higher memory cost
- **Feature flags**: no built-in audit trail. Redis keys can be changed by anyone with access. Combine with ACLs (kata 17) to restrict who can modify feature keys
- **Autocomplete**: lex ordering is byte-wise and case-sensitive. Always normalize inputs to lowercase before storing. The `\xff` trick works for ASCII/UTF-8 single-byte prefixes; for multi-byte Unicode, use `\xff\xff\xff\xff` or a RediSearch index

## Stretch goal

Combine Pattern A (login tracker) with Pattern D (feature flags) to build a "progressive security" system: users in the `feature:strict-auth:users` set get a lower failure threshold (3 attempts) while everyone else gets 5. Implement it as a single Lua script.

---

[← Modules and Extensions](19-modules-and-extensions.md)
