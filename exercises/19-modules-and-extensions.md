# Exercise 19: Modules and Extensions

[← Client-Side Caching](18-client-side-caching.md) | [Next: Real-World Patterns →](20-real-world-patterns.md)

## Objective

Survey the Redis module ecosystem so you know what is available *outside* core Redis and when reaching for a module is the right call.

## Prerequisites

- you have completed the core data structure katas (02, 09)
- you understand why modules are powerful and risky (kata 17 — `MODULE LOAD` is the single most dangerous command in Redis)

## Why this kata is a survey

Modules are native shared libraries that Redis loads at startup. They run in-process, share memory with the server, and add new commands and data types. The big modules in the ecosystem (RedisJSON, RediSearch, RedisBloom, RedisTimeSeries) are not part of core Redis — they are separate projects that the Redis company bundles into a distribution called **Redis Stack**.

This kata is intentionally a *survey*, not a deep dive. Each module is its own learning track. The goal here is:

1. Know which problems each module solves
2. Know how to *try* them quickly with the Redis Stack image
3. Know the operational and licensing implications before adopting one

## How to get the modules

The simplest path is the official Redis Stack image:

```yaml
# docker-compose.stack.yml — overrides redis with the Stack image
services:
  redis:
    image: redis/redis-stack-server:latest
    ports:
      - "6379:6379"
```

Bring it up with `docker compose -f docker-compose.yml -f docker-compose.stack.yml up -d redis`. The Stack image bundles RedisJSON, RediSearch, RedisBloom, and RedisTimeSeries pre-loaded. Verify with:

```
MODULE LIST
```

You should see entries like `name=ReJSON`, `name=search`, `name=bf`, `name=timeseries`.

## RedisJSON

Native JSON document storage with path-based access.

```
JSON.SET user:42 $ '{"name":"alice","tags":["redis","ops"],"score":10}'
JSON.GET user:42 $.name
# => ["alice"]
JSON.ARRAPPEND user:42 $.tags '"distributed"'
JSON.NUMINCRBY user:42 $.score 5
JSON.GET user:42
# => {"name":"alice","tags":["redis","ops","distributed"],"score":15}
```

**Use when:**
- you have nested document data and the alternative is encoding/decoding JSON in the application on every read-modify-write
- you need atomic field-level updates inside a document (`JSON.NUMINCRBY`, `JSON.ARRAPPEND`)
- you want JSONPath queries (`$.users[?(@.score>10)].name`)

**Don't use when:**
- a hash with `HINCRBY` already does what you need — hashes are cheaper and part of core
- you need full document search — combine with RediSearch instead

## RediSearch

Full-text search, secondary indexing, and vector similarity search over hashes or JSON documents.

```
FT.CREATE idx:users ON JSON PREFIX 1 user: SCHEMA $.name AS name TEXT $.score AS score NUMERIC SORTABLE
FT.SEARCH idx:users "@score:[10 100] alice"
FT.AGGREGATE idx:users "*" GROUPBY 1 @name REDUCE COUNT 0 AS count
```

For vector search (RAG, semantic similarity):

```
FT.CREATE idx:embeddings ON HASH PREFIX 1 doc: SCHEMA embedding VECTOR HNSW 6 TYPE FLOAT32 DIM 1536 DISTANCE_METRIC COSINE
FT.SEARCH idx:embeddings "*=>[KNN 5 @embedding $vec]" PARAMS 2 vec "<binary>" DIALECT 2
```

**Use when:**
- you need full-text search or filtering inside Redis instead of bouncing to Elasticsearch / OpenSearch / Postgres
- you need vector search with low latency (LLM embeddings, recommendations)
- your dataset already lives in Redis as hashes or JSON

**Don't use when:**
- you need cross-cluster search at scale, complex relevance tuning, or analytics aggregations — a dedicated search engine is still better
- your search index would be larger than your Redis memory budget

## RedisBloom

Probabilistic data structures: Bloom filter, Cuckoo filter, Count-Min Sketch, Top-K, t-digest.

```
BF.RESERVE seen:emails 0.001 1000000
BF.ADD seen:emails alice@example.com
# => 1  (added)
BF.EXISTS seen:emails alice@example.com
# => 1  (probably present)
BF.EXISTS seen:emails new@example.com
# => 0  (definitely absent)

CMS.INITBYDIM page-views 2000 5
CMS.INCRBY page-views home 1 about 1 home 1
CMS.QUERY page-views home about
# => 2 1

TOPK.RESERVE trending 10 2000 7 0.925
TOPK.ADD trending #redis #db #cache #redis
TOPK.LIST trending
```

**Use when:**
- you need to track membership of huge sets cheaply (deduplication, "have we seen this email/IP/URL before?")
- exact counts are not required (HyperLogLog from kata 09 covers cardinality; Bloom filter covers membership)
- you need approximate top-K or quantile estimation

**Don't use when:**
- false positives are unacceptable — Bloom and Cuckoo filters give probabilistic answers by design
- the dataset is small enough that a regular `SET` membership check is fast and simple

## RedisTimeSeries

Time-series data with downsampling and retention.

```
TS.CREATE temp:room1 RETENTION 86400000 LABELS room 1 sensor temperature
TS.ADD temp:room1 * 21.5
TS.ADD temp:room1 * 21.7
TS.RANGE temp:room1 - +
TS.MRANGE - + FILTER sensor=temperature
TS.CREATERULE temp:room1 temp:room1:1h AGGREGATION avg 3600000
```

**Use when:**
- you need to ingest high-frequency metrics into Redis (IoT sensors, application metrics) and run rolling aggregations
- you want one storage tier instead of running both Redis and Prometheus/InfluxDB

**Don't use when:**
- you already operate Prometheus or InfluxDB and the team is familiar with those query languages
- your retention requirements run into years — RedisTimeSeries holds everything in memory

## Operational reality check

Modules are powerful but they shift the risk profile of your Redis:

- **Native code in the server process**. A bug in a module can crash or corrupt Redis. Stick to well-known modules (the four above) and pin versions
- **`MODULE LOAD` is forbidden in most production ACLs** (kata 17). Modules are loaded at startup via `loadmodule` directives in `redis.conf`, not by clients
- **Cluster compatibility varies by module**. RedisJSON and RediSearch support cluster mode but with caveats — RediSearch in particular requires careful sharding and `FT.SEARCH` has cross-shard limitations
- **Memory usage is harder to predict**. A RediSearch index can multiply your memory footprint. Always size with `MEMORY USAGE` and `INFO memory` after a representative load
- **Restart cost**. RDB-only persistence does not save module state for some modules; check each module's docs. AOF generally does

## A note on licensing and forks

In **March 2024**, Redis Inc. relicensed core Redis (versions 7.4+) from BSD to a dual-licensing model (RSALv2 / SSPLv1) that is **not** OSI-approved open source. The Linux Foundation and several major contributors responded by forking the last BSD-licensed Redis as **[Valkey](https://valkey.io/)**, which is now under active development as a drop-in BSD replacement.

What this means in practice:

- **The wire protocol and command set are the same** for current Redis 7.x and Valkey. Everything in this curriculum runs unmodified on either
- **The module ecosystem differs**. RedisJSON, RediSearch, RedisBloom, and RedisTimeSeries are Redis Inc. projects under their own restrictive licenses. Valkey is building its own module ecosystem
- **Cloud providers** (AWS, Google Cloud, Oracle, Ericsson, etc.) backed Valkey to avoid the SSPL restrictions — managed Redis-compatible services are increasingly Valkey under the hood
- **For learning**, either is fine. For production, the licensing question is real and worth a deliberate decision

This kata uses Redis Stack because it is the easiest path to all four modules in one image. If you prefer Valkey, the core concepts (kata 01–17) are identical; the modules in kata 19 will need a Valkey-compatible alternative once the Valkey module ecosystem matures.

## Live coding

Because the modules require the Redis Stack image, the project's default Docker Compose does **not** include them. To try the examples above:

```bash
# stop the default redis
docker compose stop redis

# start a one-off Redis Stack container on the same port
docker run --rm -d --name redis-stack -p 6379:6379 redis/redis-stack-server:latest

# verify modules
docker exec -it redis-stack redis-cli MODULE LIST

# try any of the JSON / search / bloom / timeseries snippets above
docker exec -it redis-stack redis-cli

# tear down when done
docker stop redis-stack
docker compose start redis
```

## Validation

- `MODULE LIST` shows the four modules loaded
- one example from each module runs without error
- you can articulate when *not* to use each module

## Failure modes and tradeoffs

- modules add features but reduce Redis's "small simple sharp tool" property — every additional module is more code, more memory, more failure surface
- module versions and core Redis versions are coupled; upgrading one may force the other
- the learning curve for RediSearch in particular is comparable to a real search engine — it is not a free win
- licensing and forks (see above) introduce procurement decisions that pure-core Redis does not have

## Stretch goal

Pick the one module that maps most directly to a real problem you have right now. Build a 50-line proof-of-concept in your language, measure latency and memory against a non-module Redis solution to the same problem, and write a one-page recommendation: "use the module" / "don't use the module" / "use the module only if X". This is the artifact that justifies adopting (or rejecting) a module in production.

---

[← Client-Side Caching](18-client-side-caching.md) | [Next: Real-World Patterns →](20-real-world-patterns.md)
