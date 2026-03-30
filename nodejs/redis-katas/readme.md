# RedisKatas

Node.js backend for the Redis katas project.

## Local development

Start infrastructure from the repository root:

```bash
docker compose up -d redis
```

Then install dependencies and run the test suite:

```bash
cd nodejs/redis-katas
npm install
npm test
```

Try the modules interactively in a REPL:

```ts
import * as fundamentals from "./src/fundamentals.js";
await fundamentals.set("greeting", "hello");
await fundamentals.get("greeting");
await fundamentals.incr("visits");
await fundamentals.setWithTtl("flash", "soon-gone", 5);
```

Start the development server:

```bash
npm run dev
```

The backend also includes:

- `data-structures` for lists, sets, sorted sets, and hashes
- `modeling` for a simple session-oriented Redis model
- `atomicity`, `lua`, and `persistence`
- `caching`, `messaging`, and `advanced`
- `lock`, `distributed-lock`, and `reliability`
- `high-availability`, `cluster`, `observability`, and `capstone`
- `playground` for live website-backed demo execution

The application connects to Redis using `REDIS_URL`, defaulting to
`redis://localhost:6379/0`. The HTTP server listens on `PORT`, defaulting
to `4000`.

Project-facing files and folders use lowercase-hyphenated names where practical.
