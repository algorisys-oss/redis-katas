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
