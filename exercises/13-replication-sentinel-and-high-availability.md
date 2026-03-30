# Exercise 13: Replication, Sentinel, and High Availability

[← Reliability Under Failure](12-reliability-under-failure.md) | [Next: Clustering and Sharding →](14-clustering-and-sharding.md)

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

### Replication commands

- `INFO replication` — shows the node's role (`master` or `slave`), connected replicas, replication offset, and lag
- `ROLE` — returns the node's role and replication details in a structured format
- `REPLICAOF host port` — make this node a replica of the given primary (use `REPLICAOF NO ONE` to promote to primary)
- `WAIT numreplicas timeout` — block until the specified number of replicas have acknowledged writes, up to `timeout` milliseconds; useful when you need stronger consistency guarantees at the cost of latency
- `CLIENT GETNAME` / `CLIENT SETNAME name` — identify connections for debugging replication clients

### Sentinel commands

These are sent to Sentinel instances (default port 26379), not to Redis data nodes:

- `SENTINEL MASTERS` — list all monitored primaries with their state
- `SENTINEL MASTER name` — get details for a specific monitored primary
- `SENTINEL REPLICAS name` — list replicas for a monitored primary
- `SENTINEL GET-MASTER-ADDR-BY-NAME name` — return the current primary's IP and port (used by clients to discover the leader)
- `SENTINEL FAILOVER name` — force a failover for testing

### Replication topology

```
        ┌─────────────┐
        │   Primary   │  ← all writes go here
        └──────┬──────┘
       ┌───────┴────────┐
  ┌────▼────┐     ┌────▼────┐
  │ Replica │     │ Replica │  ← async copies; can serve reads
  └─────────┘     └─────────┘

  Sentinel monitors all nodes and triggers failover
```

## Live coding

Both backends include a high-availability module with inspection commands that work against the running Redis instance. Use the live playground demos:

1. **Replication status** — run `INFO replication` and `ROLE` to see the current node's role and connected replicas
2. **Sentinel readiness** — attempt `SENTINEL MASTERS` to check whether Sentinel is configured (gracefully reports if not available)

### Elixir

```elixir
RedisKatas.HighAvailability.replication_info()
# => {:ok, %{info: "# Replication\nrole:master\n...", role: ["master", ...]}}

RedisKatas.HighAvailability.sentinel_masters()
# => {:error, "Sentinel not configured"} on standalone instances
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as ha from "./src/high-availability.js";
await ha.replicationInfo();
// => "# Replication\nrole:master\n..."

await ha.role();
// => ["master", ...]

await ha.sentinelMasters();
// => { error: "Sentinel not configured in this environment: ..." }
```

Note: the default Docker Compose setup runs a single Redis node. To fully exercise replication and failover, extend the compose file with a replica and Sentinel instances.

## Validation

- replication is visible through `INFO replication` output showing role and offset
- failover steps are documented clearly
- the exercise explains what clients must do during topology changes

## Failure modes and tradeoffs

- replicas can lag, so reads from replicas may return stale data
- failover changes both availability and consistency behavior; writes accepted by the old primary before failover may be lost
- client libraries need topology awareness to follow promotions; Sentinel-aware clients resolve the primary address automatically
- split-brain scenarios can occur if Sentinel quorum is misconfigured (e.g., even number of Sentinels)
- `WAIT` provides synchronous replication but blocks the caller and does not prevent data loss during hard failures

## Stretch goal

Add a client reconnect strategy and document its limits.

---

[← Reliability Under Failure](12-reliability-under-failure.md) | [Next: Clustering and Sharding →](14-clustering-and-sharding.md)
