# Exercise 14: Clustering and Sharding

[← Replication, Sentinel, and HA](13-replication-sentinel-and-high-availability.md) | [Next: Performance and Observability →](15-performance-and-observability.md)

## Objective

Learn how Redis distributes data across multiple nodes and what this changes for clients.

## Prerequisites

- you understand key design and single-node access patterns
- you can run cluster-aware Redis services in Docker

## Technical explanation

This kata covers:

- **hash slots** — Redis Cluster divides the keyspace into 16,384 slots; each key maps to a slot via `CRC16(key) mod 16384`
- **cluster-aware routing** — clients must follow `MOVED` and `ASK` redirections or use a cluster-aware driver
- **re-sharding** — slots can be migrated between nodes to balance load
- **multi-key limitations** — commands touching multiple keys (e.g., `MGET`, `SUNION`) only work when all keys hash to the same slot
- **hash tags** — `{tag}` syntax forces keys to the same slot: `user:{42}:profile` and `user:{42}:sessions` are colocated because only `42` is hashed

### Cluster commands

- `CLUSTER INFO` — general cluster state: `cluster_enabled`, `cluster_state`, `cluster_slots_assigned`, `cluster_known_nodes`
- `CLUSTER KEYSLOT key` — return the hash slot for a given key (0–16383)
- `CLUSTER NODES` — list all nodes in the cluster with their roles, slots, and connection state
- `CLUSTER SLOTS` — return the slot-to-node mapping
- `CLUSTER MEET ip port` — add a new node to the cluster
- `CLUSTER ADDSLOTS slot [slot ...]` — assign hash slots to the current node
- `CLUSTER REPLICATE node-id` — make the current node a replica of another

### Hash tag rules

Only the substring between the first `{` and the first `}` is hashed:

| Key | Hashed portion | Slot |
|-----|----------------|------|
| `cart:42` | `cart:42` (whole key) | CRC16("cart:42") mod 16384 |
| `user:{42}:profile` | `42` | CRC16("42") mod 16384 |
| `user:{42}:sessions` | `42` | CRC16("42") mod 16384 |
| `{user}:42:profile` | `user` | CRC16("user") mod 16384 |

Keys with the same hash tag are guaranteed to land in the same slot, enabling multi-key commands like `MGET` across them.

### MOVED and ASK redirections

When a client sends a command to the wrong node:

- `MOVED slot ip:port` — the slot permanently lives on another node; the client should update its slot map
- `ASK slot ip:port` — the slot is being migrated; the client should send `ASKING` followed by the command to the target node (one-time redirect)

## Live coding

Both backends include a cluster module with slot inspection that works without requiring a running cluster. Use the live playground demos:

1. **Cluster capability** — run `CLUSTER INFO` to check whether the current node is cluster-enabled (gracefully handles standalone mode)
2. **Slot preview** — calculate the hash slot for any key locally using CRC16, including hash tag extraction

### Elixir

```elixir
RedisKatas.Cluster.cluster_info()
# => {:ok, "cluster_enabled:0\n..."} on standalone

RedisKatas.Cluster.keyslot("cart:42")
# => {:ok, 9189}

RedisKatas.Cluster.keyslot("user:{42}:profile")
# => {:ok, 13784}

RedisKatas.Cluster.keyslot("user:{42}:sessions")
# => {:ok, 13784}  (same slot — colocated!)
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as cluster from "./src/cluster.js";
await cluster.clusterInfo();
// => { error: "Cluster mode not enabled in this environment: ..." }

cluster.keyslot("cart:42");
// => 9189

cluster.keyslot("user:{42}:profile");
// => 13784

cluster.keyslot("user:{42}:sessions");
// => 13784  (same slot — colocated!)
```

Note: the default Docker Compose runs a single Redis node. The slot calculations work locally to demonstrate the concept. To fully exercise clustering, extend the compose file with a multi-node cluster.

## Validation

- slot behavior is visible through the keyslot calculations
- the exercise explains why some key combinations fail across slots
- hash tags demonstrate how to keep related keys colocated

## Failure modes and tradeoffs

- cluster scaling changes which commands stay convenient; multi-key commands only work within a single slot
- key design matters more when locality affects correctness
- topology changes can surprise naive clients with `MOVED` redirections; smart clients cache the slot map and refresh on `MOVED`
- cross-slot operations fail with `(error) CROSSSLOT` — this is not recoverable without redesigning keys
- Lua scripts (`EVAL`/`EVALSHA`) and Redis Functions (`FCALL`) in a cluster must declare all keys in `KEYS`, and **all of those keys must hash to the same slot**. Cross-slot scripts are rejected outright with `(error) CROSSSLOT Keys in request don't hash to the same slot` — there is no `MOVED`/`ASK` redirection for scripts. Use hash tags to colocate the keys a script needs

## Stretch goal

Design a set of keys for a user feature (profile, sessions, cart) using hash tags and verify they all land in the same slot.

---

[← Replication, Sentinel, and HA](13-replication-sentinel-and-high-availability.md) | [Next: Performance and Observability →](15-performance-and-observability.md)
