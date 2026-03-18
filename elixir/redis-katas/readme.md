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

The application starts a named Redix connection at `RedisKatas.Redis` using
`REDIS_URL`, defaulting to `redis://localhost:6379/0`.

Project-facing files and folders use lowercase-hyphenated names where practical.
Some Elixir runtime identifiers still use underscores because the toolchain expects them, such as the OTP app name `:redis_katas`.
