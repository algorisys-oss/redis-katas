# Exercise 08: Pub/Sub and Streams

[← Caching Patterns](07-caching-patterns.md) | [Next: Advanced Redis Features →](09-advanced-redis-features.md)

## Objective

Compare transient messaging with replayable event processing in Redis.

## Prerequisites

- you understand lists and basic queue ideas
- you can run concurrent tasks or processes

## Technical explanation

This kata covers two messaging models with fundamentally different delivery guarantees.

### Pub/Sub

Ephemeral delivery where messages are only seen by subscribers connected at publish time:

- `SUBSCRIBE channel [channel ...]` — listen for messages on one or more channels (blocks the connection)
- `UNSUBSCRIBE [channel ...]` — stop listening
- `PUBLISH channel message` — send a message to all current subscribers; returns the number of receivers
- `PSUBSCRIBE pattern` — subscribe to channels matching a glob pattern (e.g., `feed:*`)

A Pub/Sub connection is dedicated: once a client calls `SUBSCRIBE`, it can only receive messages and run `SUBSCRIBE`/`UNSUBSCRIBE`/`PING` on that connection.

> **Footgun:** because the connection is dedicated, **a single ioredis or Redix client cannot do both `SUBSCRIBE` and normal commands**. You must open a second connection: one to `SUBSCRIBE`, another to `PUBLISH`/`GET`/`SET`/etc. The Node demo in this kata illustrates the pattern by creating a separate `subscriber` client — see [`nodejs/redis-katas/src/messaging.ts`](../nodejs/redis-katas/src/messaging.ts).

### Streams

Durable, append-only event logs with auto-generated IDs (since Redis 5):

- `XADD stream * field value [field value ...]` — append an entry; `*` auto-generates a timestamp-based ID
- `XREAD [COUNT n] [BLOCK ms] STREAMS stream [stream ...] id [id ...]` — read entries with IDs **strictly greater than** the supplied ID. Use `0-0` (or `0`) to read from the very start; use the last ID you saw to resume. Subtle: `XREAD` with the last-seen ID will **not** re-deliver that entry, only newer ones
- `XRANGE stream start end [COUNT n]` — read entries in a range; use `-` and `+` for min/max
- `XLEN stream` — return the number of entries in the stream
- `XTRIM stream MAXLEN|MINID n` — trim the stream to prevent unbounded growth

### Consumer groups

Allow multiple consumers to divide work on a stream:

- `XGROUP CREATE stream group-name id [MKSTREAM]` — create a consumer group starting at `id` (use `$` for new entries only, `0` for all)
- `XREADGROUP GROUP group consumer [COUNT n] [BLOCK ms] STREAMS stream >` — read undelivered entries for this consumer; `>` means new entries only
- `XACK stream group id [id ...]` — acknowledge entries as processed
- `XPENDING stream group [start end count]` — list entries delivered but not yet acknowledged
- `XCLAIM stream group consumer min-idle-time id [id ...]` — reassign stale entries to a different consumer
- `XAUTOCLAIM stream group consumer min-idle-time start [COUNT n]` — Redis 6.2+ convenience command that claims pending entries idle for at least `min-idle-time` ms in a single call

### Worked walkthrough — consumer groups, crash, and recovery

This is the most important pattern in Redis Streams. We will reproduce it end-to-end using two `redis-cli` sessions so you can see exactly what each command does to the pending entries list (PEL).

**Step 1 — set up the stream and group**

```bash
docker exec -it redis-katas-redis redis-cli

127.0.0.1:6379> XADD orders '*' id 1 user alice item book
"1710000000000-0"
127.0.0.1:6379> XADD orders '*' id 2 user bob item pen
"1710000001000-0"
127.0.0.1:6379> XADD orders '*' id 3 user carol item lamp
"1710000002000-0"
127.0.0.1:6379> XGROUP CREATE orders processors 0 MKSTREAM
OK
```

We start the group at `0` so it sees all existing entries. Use `$` to start from "only new entries from now on".

**Step 2 — consumer A reads two entries (but does NOT ack)**

```
127.0.0.1:6379> XREADGROUP GROUP processors consumer-a COUNT 2 STREAMS orders '>'
1) 1) "orders"
   2) 1) 1) "1710000000000-0"
         2) 1) "id"
            2) "1"
            3) "user"
            4) "alice"
            5) "item"
            6) "book"
      2) 1) "1710000001000-0"
         2) 1) "id"
            2) "2"
            ...
```

Both entries are now in the **pending entries list** for `consumer-a`. They have been delivered but not acknowledged.

**Step 3 — inspect the PEL**

```
127.0.0.1:6379> XPENDING orders processors
1) (integer) 2                            # 2 pending
2) "1710000000000-0"                      # min id
3) "1710000001000-0"                      # max id
4) 1) 1) "consumer-a"
      2) "2"                              # consumer-a holds 2

127.0.0.1:6379> XPENDING orders processors - + 10
1) 1) "1710000000000-0"
   2) "consumer-a"
   3) (integer) 12345                     # idle time in ms
   4) (integer) 1                         # delivery count
2) 1) "1710000001000-0"
   2) "consumer-a"
   3) (integer) 12345
   4) (integer) 1
```

**Step 4 — consumer A successfully processes one entry and acks it**

```
127.0.0.1:6379> XACK orders processors 1710000000000-0
(integer) 1
```

The PEL now contains only the second entry.

**Step 5 — simulate consumer A crashing**

There is no command for "crash"; the way Redis sees it, `consumer-a` simply stops sending heartbeats. The unacked entry sits in the PEL with an increasing idle time.

**Step 6 — consumer B claims the orphaned entry after a timeout**

In a real worker pool, you'd run a sweeper periodically. From a fresh `redis-cli` session:

```bash
docker exec -it redis-katas-redis redis-cli

# wait a few seconds so the entry's idle time grows

127.0.0.1:6379> XAUTOCLAIM orders processors consumer-b 5000 0
1) "0-0"                                            # next cursor
2) 1) 1) "1710000001000-0"                          # claimed entries
      2) 1) "id"
         2) "2"
         ...
3) (empty array)                                    # deleted entries (not relevant here)
```

`XAUTOCLAIM ... 5000 0` means "claim every entry idle for at least 5000 ms, starting from cursor `0`". The entry now belongs to `consumer-b` and its delivery count has incremented to `2`. `consumer-b` processes it and acks:

```
127.0.0.1:6379> XACK orders processors 1710000001000-0
(integer) 1
```

**Step 7 — pick up the third entry (which neither consumer has seen yet)**

```
127.0.0.1:6379> XREADGROUP GROUP processors consumer-b COUNT 10 STREAMS orders '>'
# returns the third entry, which becomes pending under consumer-b
127.0.0.1:6379> XACK orders processors 1710000002000-0
(integer) 1
127.0.0.1:6379> XPENDING orders processors
1) (integer) 0                            # PEL is empty
```

### Why this matters

This pattern — `XADD` to publish, `XREADGROUP` to consume, `XACK` to confirm, `XPENDING`/`XAUTOCLAIM` to recover from worker crashes — is how production Redis-based work queues are built. The PEL is the durability boundary: an entry is at-least-once delivered, never lost, and can always be claimed by another consumer if its current owner falls over. Compare this with `LPUSH`/`RPOP` from kata 16, which loses jobs if a worker crashes between pop and processing.

### Choosing between Pub/Sub and Streams

| | Pub/Sub | Streams |
|-|---------|---------|
| Durability | None (fire-and-forget) | Persistent until trimmed |
| Delivery | Only to connected subscribers | Any consumer, any time |
| Replay | No | Yes |
| Consumer groups | No | Yes |
| Use case | Live notifications, cache invalidation | Event sourcing, work queues, audit logs |

## Live coding

Both backends implement both patterns in a messaging module. Use the live playground demos:

1. **Pub/Sub event** — subscribe to a channel, publish a message, and receive it in the same flow
2. **Stream event** — append an entry with `XADD` and read it back with `XREAD`

### Elixir

```elixir
RedisKatas.Messaging.publish_and_receive("feed:updates", "score changed")
# => {:ok, %{published: 1, received: "score changed"}}

RedisKatas.Messaging.append_event("events", %{type: "score-updated", user: "42"})
# => {:ok, "1710..."}  (auto-generated stream ID)

RedisKatas.Messaging.read_events("events", "0-0")
# => {:ok, [...entries...]}
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as messaging from "./src/messaging.js";
await messaging.subscribeAndReceive("feed:updates", "score changed");
// => { published: 1, received: "score changed" }

await messaging.streamAdd("events", { type: "score-updated", user: "42" });
// => "1710..."  (auto-generated stream ID)

await messaging.streamRead("events", "0-0");
// ioredis returns a deeply nested tuple — annotated example:
// [
//   [
//     "events",                                          // stream name
//     [
//       [ "1710000000000-0",                             // entry ID
//         [ "type", "score-updated", "user", "42" ] ]    // flat [field, value, field, value]
//     ]
//   ]
// ]
```

### Python

```python
from src import messaging

messaging.subscribe_and_receive("feed:updates", "score changed")
# => {'published': 1, 'received': 'score changed'}

messaging.stream_add("events", {"type": "score-updated", "user": "42"})
# => "1710..."

messaging.stream_read("events", "0-0")
# => [['events', [('1710...', {'type': 'score-updated', 'user': '42'})]]]
```

## Validation

- Pub/Sub events are visible only to connected subscribers
- stream messages can be read later by any consumer
- consumer acknowledgements are observable

## Failure modes and tradeoffs

- Pub/Sub is not durable: if no subscriber is listening, the message is lost forever
- streams add coordination complexity but guarantee delivery with consumer groups
- message ordering and retries must be reasoned about clearly
- streams grow unbounded unless trimmed with `MAXLEN` or `MINID`
- `XREADGROUP` with `>` only returns new entries; use `XPENDING` + `XCLAIM` to recover stale entries from crashed consumers

## Stretch goal

Simulate a consumer restart and recover pending messages from a stream group using `XPENDING` and `XCLAIM`.

---

[← Caching Patterns](07-caching-patterns.md) | [Next: Advanced Redis Features →](09-advanced-redis-features.md)
