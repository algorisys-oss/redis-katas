# Exercise 13: Replication, Sentinel, and High Availability

## Objective

Introduce Redis topologies used for replication and failover.

## Prerequisites

- you understand single-node Redis behavior
- you can run multiple Redis services in Docker

## Technical explanation

This kata should cover:

- master-replica replication
- replica lag and read consistency
- Sentinel responsibilities
- failover behavior
- application impact during role changes

## Live coding

Create a Docker-based scenario that:

1. starts a primary and replica
2. verifies replication
3. simulates or observes failover
4. records how the client reacts

## Validation

- replication is visible through commands or observed reads
- failover steps are documented clearly
- the exercise explains what clients must do during topology changes

## Failure modes and tradeoffs

- replicas can lag
- failover changes availability and consistency behavior
- client libraries need topology awareness

## Stretch goal

Add a client reconnect strategy and document its limits.
