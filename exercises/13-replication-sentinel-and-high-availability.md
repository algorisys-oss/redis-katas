# Exercise 13: Replication, Sentinel, and High Availability

## Objective

Introduce Redis topologies used for replication and failover.

## Prerequisites

- you understand single-node Redis behavior
- you can run multiple Redis services in Docker

## Technical explanation

This kata covers:

- **master-replica replication** — replicas asynchronously copy the primary's dataset; reads can be distributed but may be stale
- **replica lag** — the time between a write on the primary and its appearance on a replica; this is not a bug but a design tradeoff
- **Redis Sentinel** — a separate process that monitors primaries and replicas, triggers automatic failover, and notifies clients of topology changes
- **failover behavior** — when the primary goes down, Sentinel promotes a replica; during the transition, writes may be lost or rejected
- **application impact** — clients must handle connection errors, re-resolve the primary address, and tolerate brief unavailability

## Live coding

The `RedisKatas.HighAvailability` module provides inspection commands that work against the running Redis instance. Use the live playground demos:

1. **Replication status** — run `INFO replication` and `ROLE` to see the current node's role and connected replicas
2. **Sentinel readiness** — attempt `SENTINEL MASTERS` to check whether Sentinel is configured (gracefully reports if not available)

Available operations in `iex`:

```elixir
RedisKatas.HighAvailability.replication_info()
RedisKatas.HighAvailability.sentinel_masters()
```

Note: the default Docker Compose setup runs a single Redis node. To fully exercise replication and failover, extend the compose file with a replica and Sentinel instances.

## Validation

- replication is visible through `INFO replication` output
- failover steps are documented clearly
- the exercise explains what clients must do during topology changes

## Failure modes and tradeoffs

- replicas can lag, so reads from replicas may return stale data
- failover changes both availability and consistency behavior
- client libraries need topology awareness to follow promotions
- split-brain scenarios can occur if Sentinel quorum is misconfigured

## Stretch goal

Add a client reconnect strategy and document its limits.
