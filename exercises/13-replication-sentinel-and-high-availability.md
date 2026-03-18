# Exercise 13: Replication, Sentinel, and High Availability

## Objective

Explore how Redis behaves in replicated and failover-capable deployments.

## Technical explanation

This kata should cover:

- master-replica replication
- failover concepts
- Sentinel basics
- client behavior during topology changes
- operational caveats

## Live coding

Run a Docker-based setup that:

1. replicates data to a follower
2. simulates failover
3. observes client behavior before and after the change

## Validation

- replication is visible
- failover behavior is captured
- application impact is documented

## Stretch goal

Add a small client retry strategy around failover transitions.

## Notes

Status: placeholder kata to be expanded.
