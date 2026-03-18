# Exercise 14: Clustering and Sharding

## Objective

Learn how Redis distributes data across multiple nodes and what this changes for clients.

## Prerequisites

- you understand key design and single-node access patterns
- you can run cluster-aware Redis services in Docker

## Technical explanation

This kata covers:

- **hash slots** — Redis Cluster divides the keyspace into 16,384 slots; each key maps to a slot via CRC16
- **cluster-aware routing** — clients must follow `MOVED` and `ASK` redirections or use a cluster-aware driver
- **re-sharding** — slots can be migrated between nodes to balance load
- **multi-key limitations** — commands touching multiple keys (e.g., `MGET`, `SUNION`) only work when all keys hash to the same slot
- **hash tags** — `{tag}` syntax forces keys to the same slot: `user:{42}:profile` and `user:{42}:sessions` are colocated

## Live coding

The `RedisKatas.Cluster` module provides slot inspection without requiring a running cluster. Use the live playground demos:

1. **Cluster capability** — run `CLUSTER INFO` to check whether the current node is cluster-enabled (gracefully handles standalone mode)
2. **Slot preview** — calculate the hash slot for any key locally using CRC16, including hash tag extraction

Available operations in `iex`:

```elixir
RedisKatas.Cluster.cluster_info()
RedisKatas.Cluster.keyslot("cart:42")
RedisKatas.Cluster.keyslot("user:{42}:profile")
RedisKatas.Cluster.keyslot("user:{42}:sessions")
```

Note: the default Docker Compose runs a single Redis node. The slot calculations work locally to demonstrate the concept. To fully exercise clustering, extend the compose file with a multi-node cluster.

## Validation

- slot behavior is visible through the keyslot calculations
- the exercise explains why some key combinations fail across slots
- hash tags demonstrate how to keep related keys colocated

## Failure modes and tradeoffs

- cluster scaling changes which commands stay convenient
- key design matters more when locality affects correctness
- topology changes can surprise naive clients with `MOVED` redirections
- cross-slot operations fail silently or with errors depending on the client

## Stretch goal

Design a set of keys for a user feature (profile, sessions, cart) using hash tags and verify they all land in the same slot.
