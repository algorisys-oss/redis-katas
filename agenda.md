# Redis Katas Agenda

## Goal

Build a hands-on Redis learning track that starts with beginner concepts and grows into advanced and distributed system scenarios.

The project should:

- teach Redis incrementally through small exercises
- include technical explanations and live coding in every exercise
- support multiple backends for implementations, starting with Elixir
- include a SolidJS frontend for interactive exercise walkthroughs and demos
- use Docker images for required infrastructure such as Redis and PostgreSQL when needed
- cover both single-node Redis patterns and distributed coordination topics

## Teaching Format

Each exercise should include:

1. Learning objective
2. Technical explanation
3. Live coding task
4. Validation or tests
5. Stretch goal
6. Notes on operational behavior, failure modes, and tradeoffs

Kata files should be stored as Markdown files using the format `01-title.md`.

## Naming Conventions

- all project file and folder names should use lowercase-hyphenated naming
- kata files should follow the `01-title.md` pattern
- keep names descriptive and stable so links stay predictable
- allow framework-required exceptions only where tooling expects a specific filename or runtime identifier

## Environment Strategy

- use Docker Compose to run Redis and supporting services
- begin with a primary Elixir implementation
- build the frontend with SolidJS
- use Tailwind CSS for styling with no inline styles
- keep styles organized by page, component, and UI behavior
- keep room for future backends or client libraries in other languages
- make exercises runnable locally with minimal host dependencies
- add PostgreSQL where shared data, coordination, or Redis consistency workflows benefit from it

## Frontend Conventions

- use SolidJS for the learning interface and interactive demos
- use Tailwind CSS utilities through reusable component patterns
- do not use inline styles
- keep styling concerns separated by page, component, and behavior
- prefer clear naming and structure; use BEM-style conventions only where they help readability around custom classes
- preserve a maintainable design system as the exercise library grows

## Proposed Learning Path

### 0. Project Bootstrapping

Set up the learning environment and shared conventions.

- Docker Compose for Redis and optional PostgreSQL
- base Elixir app structure
- base SolidJS app structure
- Tailwind CSS configuration and styling conventions
- common scripts for reset, seed, and test runs
- README guidance for running each kata

### 1. Redis Fundamentals

Introduce Redis as an in-memory data structure store.

- what Redis is and where it fits
- keys, expiration, and basic commands
- strings and counters
- basic CRUD from Elixir
- live coding: connect to Redis, set/get values, increment counters, set TTLs

### 2. Core Data Structures

Learn the main Redis data types through practical examples.

- lists for queues
- sets for uniqueness
- sorted sets for ranking and scheduling
- hashes for object-like storage
- live coding: build small utilities around each structure

### 3. Modeling with Redis

Teach how to choose data structures intentionally.

- key naming strategy
- denormalization
- secondary indexes using sets or sorted sets
- TTL-based modeling
- live coding: model a small feature like sessions, carts, or leaderboards

### 4. Atomicity and Transactions

Explain how Redis handles concurrent updates safely.

- single-threaded execution model
- MULTI/EXEC
- WATCH for optimistic locking
- race conditions and lost updates
- live coding: fix a concurrency bug with transactions

### 5. Lua and Server-Side Logic

Move repeated multi-step logic closer to Redis.

- when Lua helps
- atomic scripts
- performance and maintainability tradeoffs
- live coding: implement a rate limiter or stock decrement with Lua

### 6. Persistence and Durability

Cover what happens beyond memory.

- RDB snapshots
- AOF
- persistence tradeoffs
- recovery expectations
- live coding: inspect persistence settings and test restart behavior

### 7. Caching Patterns

Use Redis as a cache with clear boundaries.

- cache-aside
- write-through and write-behind discussion
- TTL, invalidation, and stale data risks
- Redis with PostgreSQL-backed shared data that must remain consistent under concurrent workers
- live coding: add caching to a read-heavy feature

### 8. Pub/Sub and Streams

Introduce messaging use cases.

- Pub/Sub basics and delivery limitations
- Streams, consumer groups, and replay
- choosing Pub/Sub vs Streams
- live coding: build a small event pipeline

### 9. Advanced Redis Features

Cover more powerful and less obvious capabilities.

- pipelines and batching
- HyperLogLog
- bitmaps and bitfields
- geospatial commands
- probabilistic and performance-oriented patterns
- live coding: benchmark or build one advanced example per feature

### 10. Locks and Coordination

Introduce locking inside a single Redis deployment.

- SET NX EX
- lock ownership and safe release
- lease expiration
- failure cases such as clock drift, long pauses, and lost ownership
- live coding: build a simple Redis-backed lock in Elixir

### 11. Distributed Locking

Move from local coordination to distributed scenarios.

- why distributed locking is hard
- Redlock overview
- assumptions and criticisms
- correctness vs availability tradeoffs
- live coding: implement and test a distributed lock workflow

### 12. Reliability Under Failure

Make failure handling a first-class topic.

- network partitions
- process crashes
- retries and idempotency
- duplicate work and exactly-once myths
- live coding: simulate failure and observe behavior

### 13. Replication, Sentinel, and High Availability

Explore production-style Redis topologies.

- master-replica replication
- failover concepts
- Redis Sentinel basics
- client behavior during failover
- live coding: run a failover scenario in Docker

### 14. Clustering and Sharding

Scale beyond a single Redis node.

- hash slots
- multi-key limitations
- data locality considerations
- cluster-aware client behavior
- live coding: connect to a Redis Cluster and handle routing

### 15. Performance and Observability

Teach how to reason about Redis in real systems.

- memory usage and eviction policies
- hot keys
- latency sources
- slowlog, info, and monitoring
- live coding: inspect and tune a workload

### 16. Capstone Scenarios

End with realistic exercises that combine multiple concepts.

Suggested capstones:

- job queue with retries and visibility semantics
- leaderboard with real-time updates
- cache plus database consistency exercise
- distributed lock protected workflow
- rate limiter with observability and failure testing

### 17. Security and ACLs

Defend Redis against real-world threats.

- network exposure and `protected-mode`
- `requirepass` (legacy) and the Redis 6+ ACL system
- least-privilege users: key patterns, command categories, pub/sub channels
- dangerous commands: disable or rename `FLUSHALL`, `CONFIG`, `MODULE LOAD`
- TLS fundamentals
- live coding: set a password, create a restricted ACL user, verify denied commands

### 18. Client-Side Caching

Eliminate network round-trips for hot keys with server-assisted invalidation.

- `CLIENT TRACKING` modes: default (per-key), broadcasting (`BCAST`), `OPTIN`/`OPTOUT`
- RESP3 push messages vs RESP2 redirect
- invalidation lifecycle and cache-flush-on-disconnect safety
- live coding: two-terminal walkthrough showing invalidations flow in real time

### 19. Modules and Extensions

Survey the Redis module ecosystem beyond core.

- RedisJSON, RediSearch (full-text + vector), RedisBloom, RedisTimeSeries
- Redis Stack image for quick trials
- operational and licensing reality check (SSPL, Valkey fork)
- live coding: start a Redis Stack container, try one snippet per module

### 20. Real-World Patterns

Combine multiple Redis techniques into five production-ready mini use cases.

- **Login attempt tracker + account lockout** — INCR with TTL as a self-cleaning state machine, Lua atomic check-and-lock
- **Sliding window rate limiter** — sorted set with timestamp scores, eliminates fixed-window boundary spikes
- **Real-time counters dashboard** — INCR for exact counts, HyperLogLog for unique visitors, bitmaps for active users, pipelined into a single read
- **Feature flags with percentage rollout** — kill switch + opt-in set + deterministic hash rollout, no deploys needed
- **Autocomplete with ZRANGEBYLEX** — sub-millisecond prefix matching with real-time term updates

## Initial Backend Plan

Start with Elixir for:

- Redis client integration
- concurrency-focused exercises
- supervision and failure demonstrations
- clean live-coding examples

Keep the repository structure open for additional backend folders. Current and planned layout:

- `elixir/` — Elixir backend (implemented)
- `nodejs/` — Node.js / TypeScript backend (implemented)
- `python/` — placeholder for a future Python backend

## Suggested Repository Shape

- `agenda.md`
- `docker-compose.yml`
- `exercises/`
- `exercises/01-fundamentals.md`
- `exercises/02-data-structures.md`
- `exercises/03-modeling.md`
- `shared/`
- `elixir/`
- `frontend/`
- `docs/`

## Delivery Principles

- each exercise should be runnable in isolation
- each kata should live in its own Markdown file using `01-title.md` naming
- file and folder names should follow lowercase-hyphenated naming by default
- every concept should be explained before implementation
- every implementation should be verified with tests or observable output
- frontend styling should remain consistent, reusable, and free of inline CSS
- advanced topics should include caveats, not just happy paths
- distributed scenarios should intentionally show where naive solutions break

## Recommended First Build Order

1. bootstrap Docker and Elixir app
2. bootstrap SolidJS frontend with Tailwind CSS
3. create fundamentals kata
4. add data structure exercises
5. add transactions and Lua
6. add caching and PostgreSQL-backed consistency exercises
7. add locks and distributed locking
8. add replication, failover, and clustering exercises
