# Exercise 08: Pub/Sub and Streams

## Objective

Compare transient messaging with replayable event processing in Redis.

## Prerequisites

- you understand lists and basic queue ideas
- you can run multiple Elixir processes

## Technical explanation

This kata should cover:

- Pub/Sub basics and ephemeral delivery
- Streams and durable event logs
- consumer groups
- acknowledgements
- when to choose one model over the other

## Live coding

Create a `RedisKatas.Messaging` module or pair of modules that:

1. publishes live events with Pub/Sub
2. appends durable events to a stream
3. consumes stream events with a group

## Validation

- Pub/Sub events are visible only to connected subscribers
- stream messages can be read later
- consumer acknowledgements are observable

## Failure modes and tradeoffs

- Pub/Sub is not durable
- streams add coordination complexity
- message ordering and retries must be reasoned about clearly

## Stretch goal

Simulate a consumer restart and recover pending messages from a stream group.
