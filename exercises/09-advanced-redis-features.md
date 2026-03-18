# Exercise 09: Advanced Redis Features

## Objective

Explore features that unlock performance or specialized use cases.

## Prerequisites

- you understand the core Redis data structures
- you are comfortable reading command documentation

## Technical explanation

This kata should cover:

- pipelines for reducing round-trips
- HyperLogLog for approximate cardinality
- bitmaps and bitfields for dense state tracking
- geospatial commands
- choosing exact versus approximate techniques

## Live coding

Create a `RedisKatas.Advanced` module with focused examples:

1. pipeline several commands
2. estimate unique visitors with HyperLogLog
3. track daily flags in a bitmap
4. store and query nearby locations

## Validation

- each feature has a concrete example
- results match the expected command behavior
- the tradeoffs are documented in the kata notes

## Failure modes and tradeoffs

- approximate structures are not exact
- compact representations can be harder to debug
- batching helps latency but does not replace good modeling

## Stretch goal

Measure the difference between pipelined and non-pipelined command execution.
