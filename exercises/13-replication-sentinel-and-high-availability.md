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

### Python

```python
from src import high_availability as ha

ha.replication_info()
# => {'role': 'master', 'connected_slaves': 0, ...}

ha.role()
# => ['master', ...]

ha.sentinel_masters()
# => {'error': 'Sentinel not configured: ...'} on standalone
```

### Live walkthrough — bring up a 1-primary / 2-replica / 3-sentinel topology

The project ships a standalone compose file at [`docker-compose.sentinel.yml`](../docker-compose.sentinel.yml) that spins up the full topology on different host ports so it does not collide with the default single-node Redis on 6379.

```bash
# from the repo root
docker compose -f docker-compose.sentinel.yml up -d
docker compose -f docker-compose.sentinel.yml ps
```

You should see six containers: `redis-sentinel-primary`, `redis-sentinel-replica-1`, `redis-sentinel-replica-2`, and `redis-sentinel-1`/`-2`/`-3`.

**Verify replication is healthy**

```bash
docker exec -it redis-sentinel-primary redis-cli INFO replication
# role:master
# connected_slaves:2
# slave0:ip=...,state=online,offset=...
# slave1:ip=...,state=online,offset=...

docker exec -it redis-sentinel-replica-1 redis-cli INFO replication
# role:slave
# master_host:primary
# master_link_status:up
```

**Verify Sentinel is monitoring**

```bash
docker exec -it redis-sentinel-1 redis-cli -p 26379 SENTINEL MASTERS
# 1) 1) "name"
#    2) "mymaster"
#    3) "ip"
#    4) "172.x.x.x"
#    5) "port"
#    6) "6379"
#    ...
docker exec -it redis-sentinel-1 redis-cli -p 26379 SENTINEL GET-MASTER-ADDR-BY-NAME mymaster
# 1) "172.x.x.x"
# 2) "6379"
```

**Trigger a failover**

Two ways: politely (`SENTINEL FAILOVER`) or brutally (kill the primary).

```bash
# brutal — what production failures actually look like
docker compose -f docker-compose.sentinel.yml stop primary

# wait ~5 seconds for Sentinel to reach quorum on "down"
sleep 6

docker exec -it redis-sentinel-1 redis-cli -p 26379 SENTINEL GET-MASTER-ADDR-BY-NAME mymaster
# now points at one of the replicas — that replica was promoted

docker exec -it redis-sentinel-replica-1 redis-cli INFO replication
# role:master   ← this node was promoted

# bring the old primary back
docker compose -f docker-compose.sentinel.yml start primary
sleep 2
docker exec -it redis-sentinel-primary redis-cli INFO replication
# role:slave    ← it has rejoined as a replica of the new primary
```

This is the full end-to-end failover lifecycle: detection → quorum → promotion → reconfiguration → recovery. Watch the Sentinel logs during the failover for the play-by-play:

```bash
docker logs redis-sentinel-1
# +sdown master mymaster ...
# +odown master mymaster ... quorum 2/2
# +try-failover master mymaster ...
# +elected-leader master mymaster ...
# +switch-master mymaster ...
```

**Tear down**

```bash
docker compose -f docker-compose.sentinel.yml down -v
```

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
