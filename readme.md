# Redis Katas

Hands-on Redis exercises that start with the basics and grow into advanced and distributed system scenarios.

There are three parallel backend implementations (Elixir, Node.js/TypeScript, and Python) and a SolidJS + Tailwind CSS frontend that exposes a live playground UI for each kata. PostgreSQL is included for shared-data and consistency scenarios where Redis must stay in sync across concurrent work. Each kata combines:

- technical explanation
- live coding
- runnable infrastructure
- tests or observable validation

## Prerequisites

Before you begin, make sure the following are installed and the Docker daemon is running:

- **Docker** with Compose v2 (`docker compose version` should print a version)
- **Elixir 1.15+** with `mix` (only if you want to run the Elixir backend)
- **Node.js 20+** with `npm` (only if you want to run the Node backend or the frontend)
- **Python 3.11+** (only if you want to run the Python backend)

Verify Docker is healthy before bringing up infrastructure:

```bash
docker info >/dev/null && echo "docker ok"
```

If port `6379` (Redis) or `5432` (PostgreSQL) is already in use on your host (a common collision is another local Redis), the `docker compose up` will fail with `bind: address already in use`. Stop the conflicting service or change the port mapping in [docker-compose.yml](docker-compose.yml).

## Resetting between katas

Several katas reuse key prefixes (`session:*`, `inventory:item-1`, `lock:job-42`, …). If you run them out of order or repeat a kata, leftover state from a previous run can confuse the output.

To wipe everything:

```bash
# nuke just the keyspace, keep AOF/RDB structure intact
docker exec -it redis-katas-redis redis-cli FLUSHDB

# OR — full reset including persisted snapshots and the named volume
docker compose down -v
docker compose up -d
```

`FLUSHDB` is enough between most katas. Use `docker compose down -v` only when you want a truly clean slate (for example, before exercise 06 on persistence, where leftover AOF state would be misleading).

## Project layout

- `agenda.md` contains the curriculum plan
- `docker-compose.yml` runs Redis and optional PostgreSQL locally
- `exercises/` holds the learning material for each kata as `01-title.md` files (20 exercises total)
- `docker-compose.sentinel.yml` runs a 1-primary / 2-replica / 3-sentinel topology for kata 13
- `docker-compose.cluster.yml` runs a 6-node Redis Cluster for kata 14
- `elixir/redis-katas/` is the Elixir backend implementation
- `nodejs/redis-katas/` is the Node.js/TypeScript backend implementation
- `python/redis-katas/` is the Python backend implementation
- `frontend/` hosts the SolidJS + Tailwind CSS playground

## Frontend conventions

- use SolidJS for the UI
- use Tailwind CSS for styling
- avoid inline styles
- organize styling by page, component, and UI behavior
- introduce custom classes only when needed, using clear naming conventions

## Naming conventions

- use lowercase-hyphenated names for project files and folders
- store katas as Markdown files like `01-fundamentals.md`
- keep framework-specific exceptions only where a tool expects a fixed filename or runtime identifier

## Getting started

Bring up infrastructure:

```bash
docker compose up -d
docker compose ps           # confirm redis + postgres are "running"
docker compose logs redis   # spot-check Redis startup
```

Run the Elixir backend. For interactive exploration use `iex -S mix` (the katas paste examples into this REPL); to start the HTTP API for the frontend playground, use `mix run --no-halt`:

```bash
cd elixir/redis-katas
mix deps.get
mix test                # one-time sanity check
iex -S mix              # interactive REPL — recommended while working through katas
# OR
mix run --no-halt       # long-running HTTP server for the frontend playground
```

Run the Node.js backend (parallel implementation in TypeScript):

```bash
cd nodejs/redis-katas
npm install
npm run dev                # HTTP server for the frontend playground
```

For the interactive REPL that the kata snippets paste into, use:

```bash
node --import tsx --input-type=module
```

This launches a Node REPL with TypeScript transformation enabled, so you can `import` the `.ts` modules directly. Paste any kata's `import * as ... from "./src/...js"` line (note the `.js` extension — Node ESM resolves the compiled name even though the source is `.ts`).

Run the Python backend:

```bash
cd python/redis-katas
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

For the interactive REPL that the kata snippets paste into, start Python from the `python/redis-katas/` directory:

```bash
python
```

Then import modules directly: `from src.fundamentals import *`. To start the HTTP server for the frontend playground:

```bash
python -m src.main
```

Run the frontend:

```bash
cd frontend
npm install
npm run dev
```

The playground panels in the frontend call the configured backend API (`http://localhost:4000` for Elixir by default; the Node backend uses its own port — see [nodejs/redis-katas/README.md](nodejs/redis-katas/README.md) if present).

> **Example output disclaimer:** several katas show outputs containing placeholder digits like `1710...` for stream IDs and Unix timestamps. Your actual output will have different digits — that is expected, not a bug.

## Curriculum overview

20 exercises spanning fundamentals through production patterns:

| # | Title | Focus |
|---|-------|-------|
| 01 | Fundamentals | Keys, strings, counters, TTLs, SCAN |
| 02 | Data Structures | Lists, sets, sorted sets, hashes |
| 03 | Modeling | Key naming, secondary indexes, denormalization |
| 04 | Atomicity and Transactions | MULTI/EXEC, WATCH, optimistic locking |
| 05 | Lua and Server-Side Logic | EVAL, rate limiters, stock guards |
| 06 | Persistence and Durability | RDB, AOF, hybrid, appendfsync modes |
| 07 | Caching Patterns | Cache-aside, write-through, stampede mitigation |
| 08 | Pub/Sub and Streams | Pub/Sub, streams, consumer groups with crash recovery |
| 09 | Advanced Redis Features | Pipelines, HyperLogLog, bitmaps, geospatial |
| 10 | Locks and Coordination | SET NX EX, token-based safe unlock via Lua |
| 11 | Distributed Locking | Redlock overview, Kleppmann critique, fencing tokens |
| 12 | Reliability Under Failure | Retries, idempotency keys, failure simulation |
| 13 | Replication, Sentinel, HA | Master-replica, Sentinel failover (live demo) |
| 14 | Clustering and Sharding | Hash slots, hash tags, MOVED/ASK (live demo) |
| 15 | Performance and Observability | INFO, SLOWLOG, eviction, encoding thresholds |
| 16 | Capstone Scenarios | Job queue + cache-DB consistency exercises |
| 17 | Security and ACLs | Protected-mode, requirepass, ACL users, TLS |
| 18 | Client-Side Caching | CLIENT TRACKING, RESP3, invalidation modes |
| 19 | Modules and Extensions | RedisJSON, RediSearch, RedisBloom, RedisTimeSeries |
| 20 | Real-World Patterns | Login tracker, sliding rate limiter, counters, feature flags, autocomplete |

See [agenda.md](agenda.md) for the full curriculum plan.
