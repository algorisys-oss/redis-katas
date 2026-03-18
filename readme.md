# Redis Katas

Hands-on Redis exercises that start with the basics and grow into advanced and distributed system scenarios.

The first backend is Elixir, and the frontend will be built with SolidJS. Styling will use Tailwind CSS with no inline styles. PostgreSQL is included for shared-data and consistency scenarios where Redis must stay in sync across concurrent work. Each kata is intended to combine:

- technical explanation
- live coding
- runnable infrastructure
- tests or observable validation

## Project layout

- `agenda.md` contains the curriculum plan
- `docker-compose.yml` runs Redis and optional PostgreSQL locally
- `exercises/` holds the learning material for each kata as `01-title.md` files
- `elixir/redis-katas/` is the first backend implementation
- `frontend/` will host the SolidJS learning interface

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
```

Run the Elixir backend:

```bash
cd elixir/redis-katas
mix deps.get
mix test
mix run --no-halt
```

Run the frontend:

```bash
cd frontend
npm install
npm run dev
```

The playground panels in the frontend call the Elixir backend API on `http://localhost:4000` by default.

## Initial roadmap

The current scaffold focuses on:

1. bootstrapping Docker-based infrastructure
2. preparing the Elixir backend
3. locking in SolidJS plus Tailwind CSS as the frontend stack
4. creating the first fundamentals exercise
5. expanding toward transactions, Lua, caching, locks, and distributed locking
