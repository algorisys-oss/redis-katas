# RedisKatas

Elixir backend for the Redis katas project.

## Local development

Start infrastructure from the repository root:

```bash
docker compose up -d redis
```

Then install dependencies and run the test suite:

```bash
cd elixir/redis-katas
mix deps.get
mix test
```

Try the fundamentals module in `iex`:

```elixir
RedisKatas.ping()
RedisKatas.Fundamentals.set("greeting", "hello")
RedisKatas.Fundamentals.get("greeting")
RedisKatas.Fundamentals.incr("visits")
RedisKatas.Fundamentals.set_with_ttl("flash", "soon-gone", 5)
```

The backend also includes:

- `RedisKatas.DataStructures` for lists, sets, sorted sets, and hashes
- `RedisKatas.Modeling` for a simple session-oriented Redis model
- `RedisKatas.Atomicity`, `RedisKatas.Lua`, and `RedisKatas.Persistence`
- `RedisKatas.Caching`, `RedisKatas.Messaging`, and `RedisKatas.Advanced`
- `RedisKatas.Lock`, `RedisKatas.DistributedLock`, and `RedisKatas.Reliability`
- `RedisKatas.HighAvailability`, `RedisKatas.Cluster`, `RedisKatas.Observability`, and `RedisKatas.Capstone`
- `RedisKatas.Playground` for live website-backed demo execution

The application starts a named Redix connection at `RedisKatas.Redis` using
`REDIS_URL`, defaulting to `redis://localhost:6379/0`.

Project-facing files and folders use lowercase-hyphenated names where practical.
Some Elixir runtime identifiers still use underscores because the toolchain expects them, such as the OTP app name `:redis_katas`.
