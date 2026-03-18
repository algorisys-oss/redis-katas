# Exercise 08: Pub/Sub and Streams

## Objective

Compare transient messaging with replayable event processing in Redis.

## Prerequisites

- you understand lists and basic queue ideas
- you can run multiple Elixir processes

## Technical explanation

This kata covers:

- **Pub/Sub** — ephemeral delivery where messages are only seen by subscribers connected at publish time
- **Streams** — durable, append-only event logs with auto-generated IDs (since Redis 5)
- **consumer groups** — allow multiple consumers to divide work on a stream, each processing different entries
- **acknowledgements** — `XACK` marks entries as processed so they are not re-delivered
- when to choose one model over the other

## Live coding

The `RedisKatas.Messaging` module implements both patterns. Use the live playground demos:

1. **Pub/Sub event** — subscribe to a channel, publish a message, and receive it in the same flow
2. **Stream event** — append an entry with `XADD` and read it back with `XREAD`

Available operations in `iex`:

```elixir
RedisKatas.Messaging.publish_and_receive("feed:updates", "score changed")
RedisKatas.Messaging.append_event("events", ["type", "score-updated", "user", "42"])
RedisKatas.Messaging.read_events("events", "0-0")
```

## Validation

- Pub/Sub events are visible only to connected subscribers
- stream messages can be read later by any consumer
- consumer acknowledgements are observable

## Failure modes and tradeoffs

- Pub/Sub is not durable: if no subscriber is listening, the message is lost
- streams add coordination complexity but guarantee delivery with consumer groups
- message ordering and retries must be reasoned about clearly
- streams grow unbounded unless trimmed with `MAXLEN` or `MINID`

## Stretch goal

Simulate a consumer restart and recover pending messages from a stream group using `XPENDING` and `XCLAIM`.
