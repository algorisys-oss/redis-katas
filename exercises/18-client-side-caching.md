# Exercise 18: Client-Side Caching

[← Security and ACLs](17-security-and-acls.md) | [Next: Modules and Extensions →](19-modules-and-extensions.md)

## Objective

Use Redis 6+ server-assisted client-side caching to keep a *local* in-process cache that Redis automatically invalidates when the underlying data changes.

## Prerequisites

- you understand the cache-aside pattern from kata 07
- you understand `SUBSCRIBE` semantics from kata 08
- you have a Redis 6+ server (the project's Docker image is fine)

## Why client-side caching?

Cache-aside (kata 07) sits a Redis cache *between* the application and the source of truth. Every read still pays a network round-trip to Redis. For very hot keys, that round-trip is the bottleneck — even a microsecond-fast Redis means you cannot exceed roughly 1 million reads per second per client connection.

**Client-side caching** moves the cache into the application's own memory and uses Redis as an *invalidation bus*. The application:

1. Caches values locally (in a `Map`, an LRU, etc.) keyed by Redis key name
2. Reads from local cache when present — **zero network calls**
3. On a miss, fetches from Redis and stores locally
4. Asks Redis to notify it when any of those keys change ("track" them)
5. When an invalidation arrives, drops the local entry

The result is microseconds-per-read for hot keys, with bounded staleness equal to the network round-trip from Redis to the client when an invalidation fires.

## Technical explanation

### `CLIENT TRACKING`

The mechanism is enabled per connection:

- `CLIENT TRACKING ON` — Redis remembers every key this connection reads and will send invalidation messages when any of them is modified
- `CLIENT TRACKING OFF` — stop tracking
- `CLIENT TRACKING ON REDIRECT <client-id>` — send invalidation messages to a *different* connection (the "invalidation channel"). Required when using RESP2
- `CLIENT TRACKING ON BCAST PREFIX cache:` — broadcast mode: instead of remembering per-key, get notified for any key matching the prefix(es). Cheaper for Redis (no per-key bookkeeping), noisier for the client
- `CLIENT TRACKING ON OPTIN` — only track keys after the client explicitly says `CLIENT CACHING YES` before the next command
- `CLIENT TRACKING ON NOLOOP` — do not echo invalidations back to the client that *caused* the change (almost always what you want)
- `CLIENT TRACKINGINFO` — show the current tracking status

### How invalidations are delivered

There are two transports depending on which RESP version the client speaks:

**RESP3 (preferred)** — invalidations arrive as **push messages** on the same connection. Modern clients hand them to a callback. No second connection needed:

```
HELLO 3
CLIENT TRACKING ON
GET hot:user:42
# server later pushes:
> invalidate
> 1) "hot:user:42"
```

**RESP2 (legacy)** — invalidations are sent as Pub/Sub messages on the special channel `__redis__:invalidate`. Because a subscribed connection can't run normal commands (kata 08 footgun), you must use a *second* connection for the subscription and tell the data connection to redirect there:

```
# connection 1 (data)
CLIENT ID
=> 17
CLIENT TRACKING ON REDIRECT 18
GET hot:user:42

# connection 2 (invalidations)
CLIENT ID
=> 18
SUBSCRIBE __redis__:invalidate
# message arrives when hot:user:42 changes
```

### Cache modes: default vs broadcasting

| | Default (per-key) | Broadcasting (`BCAST`) |
|---|---|---|
| What Redis remembers | Every key the client read | Just the prefix list |
| Server memory cost | O(keys * clients) | O(prefixes) |
| Invalidation noise | Only keys you actually fetched | Any key matching the prefix, even ones you never read |
| Best for | Small working set per client | Large/shared working set across many clients |

For a per-process LRU of a few thousand entries, default mode is the right choice. For a shared application cache covering everything under `cache:*`, broadcasting is cheaper for Redis.

### `OPTIN` and `OPTOUT`

By default, every read after `CLIENT TRACKING ON` is tracked. Sometimes you only want to cache *some* reads. Two opt-in modes:

- `OPTIN` — Redis tracks **only** the next command after a `CLIENT CACHING YES` marker
- `OPTOUT` — Redis tracks everything **except** the next command after a `CLIENT CACHING NO`

Use `OPTIN` when most reads are uncacheable scans and only a few are worth the local overhead.

### Elixir

```elixir
RedisKatas.ClientCaching.client_id()
RedisKatas.ClientCaching.tracking_info()
RedisKatas.ClientCaching.enable_tracking()
RedisKatas.ClientCaching.disable_tracking()
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as cc from "./src/client-caching.js";
await cc.clientId();
await cc.trackingInfo();
await cc.enableTracking();
await cc.disableTracking();
```

### Python

```python
from src import client_caching as cc

cc.client_id()
cc.tracking_info()
cc.enable_tracking()
cc.disable_tracking()
```

## Live coding

The Docker Compose Redis is already RESP3-capable. We will demonstrate using two `redis-cli` sessions and the RESP2 redirect path because it makes the invalidation channel visible.

### Two-terminal walkthrough

**Terminal A — invalidation listener**

```bash
docker exec -it redis-katas-redis redis-cli

127.0.0.1:6379> CLIENT ID
(integer) 18
127.0.0.1:6379> SUBSCRIBE __redis__:invalidate
Reading messages... (press Ctrl-C to quit)
1) "subscribe"
2) "__redis__:invalidate"
3) (integer) 1
```

Leave this terminal open and note the client id (here `18`).

**Terminal B — data client**

```bash
docker exec -it redis-katas-redis redis-cli

127.0.0.1:6379> SET hot:user:42 "alice"
OK
127.0.0.1:6379> CLIENT TRACKING ON REDIRECT 18
OK
127.0.0.1:6379> GET hot:user:42
"alice"
```

At this point, Redis is tracking `hot:user:42` for terminal B. Terminal A has seen nothing.

**Terminal C — modify the tracked key**

```bash
docker exec -it redis-katas-redis redis-cli SET hot:user:42 "bob"
```

Switch to terminal A. You should see a push:

```
1) "message"
2) "__redis__:invalidate"
3) 1) "hot:user:42"
```

Your application would react by deleting `hot:user:42` from its local in-process cache. The next read from terminal B will be a miss, will refetch from Redis, and will be re-tracked automatically.

### Try broadcasting mode

```bash
# from a fresh client, after CLIENT ID and SUBSCRIBE on the listener:
127.0.0.1:6379> CLIENT TRACKING ON REDIRECT 18 BCAST PREFIX cache:
OK
```

Now any modification to *any* key starting with `cache:` will produce an invalidation, even if the data client never read it. Use this when many clients share an overlapping working set.

### Switch to RESP3 (no second connection)

```bash
docker exec -it redis-katas-redis redis-cli -3

127.0.0.1:6379> CLIENT TRACKING ON
OK
127.0.0.1:6379> GET hot:user:42
"bob"
```

The `-3` flag asks `redis-cli` to negotiate RESP3 via `HELLO 3`. Now invalidations arrive as inline push messages on the same connection — no `REDIRECT`, no second client. This is what real RESP3-aware client libraries do under the hood.

## Validation

- a write to a tracked key produces an `__redis__:invalidate` message
- a write to an *un*tracked key produces no message in default mode
- enabling `BCAST PREFIX cache:` produces messages even for keys the data client never read, as long as they match the prefix

## Failure modes and tradeoffs

- **stale-by-one-round-trip** — there is always a window between "Redis processes the write" and "the client receives the invalidation and drops its local entry". Reads in that window return stale data. For most caching workloads this is acceptable; for correctness-critical reads it is not
- **invalidation delivery is best-effort** — if the invalidation channel disconnects, Redis sends a final `null` invalidation telling the client to flush *everything* and reset. Clients must implement this; ignoring the disconnect leaves stale data forever
- **unbounded local cache memory** — the application is responsible for evicting from its local cache. Pair client-side caching with an LRU/LFU eviction in process memory
- **broadcasting is noisy** — under `BCAST cache:`, every write to any matching key fans out to every client subscribed to that prefix. Storms are possible
- **`NOLOOP` is not the default** — without `NOLOOP`, a client that writes a tracked key gets an invalidation for its own write, which is almost never useful
- **per-key tracking memory on the server** — Redis maintains an "invalidation table" mapping keys to interested clients. With many clients tracking many keys, this table can grow significantly. `BCAST` mode avoids this cost entirely
- **does not replace cache-aside** — client-side caching is a *latency* optimization on top of Redis. Redis is still the source of cached state shared across processes. The application still needs invalidation logic at the source-of-truth layer (kata 07)

## Stretch goal

Build a tiny in-process LRU in your language of choice (a `Map` plus a doubly-linked list, or a library), wire it to a Redis client with `CLIENT TRACKING ON`, and measure the read latency for a hot key compared to the same key fetched directly from Redis without client-side caching. The difference should be roughly one network round-trip per read.

---

[← Security and ACLs](17-security-and-acls.md) | [Next: Modules and Extensions →](19-modules-and-extensions.md)
