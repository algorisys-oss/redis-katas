# Exercise 08: Pub/Sub and Streams

## Objective

Learn when to use Redis for transient messaging versus replayable event processing.

## Technical explanation

This kata should cover:

- Pub/Sub basics
- delivery limitations
- Streams
- consumer groups
- choosing Pub/Sub versus Streams

## Live coding

Build a small event flow that:

1. publishes transient updates
2. appends durable events to a stream
3. consumes events through a group

## Validation

- subscribers receive live messages
- stream consumers can read and acknowledge events
- replay behavior is visible

## Stretch goal

Simulate a consumer restart and recover from pending messages.

## Notes

Status: placeholder kata to be expanded.
