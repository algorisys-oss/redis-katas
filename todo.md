# Todo

## Completed

### Project foundation

- [x] Draft the project agenda in `agenda.md`
- [x] Define the Redis curriculum from beginner topics to distributed scenarios
- [x] Require technical explanations and live coding for every kata
- [x] Standardize kata files as Markdown using the `01-title.md` format
- [x] Standardize project naming around lowercase-hyphenated file and folder names
- [x] Update root documentation for backend, frontend, and naming conventions
- [x] Create a root `todo.md` for tracking progress

### Infrastructure

- [x] Add Docker Compose for Redis and optional PostgreSQL
- [x] Make the initial project runnable with Docker-based infrastructure

### Elixir backend

- [x] Scaffold the Elixir backend in `elixir/redis-katas`
- [x] Add a basic Redis client setup with Redix
- [x] Implement the Elixir code for the fundamentals kata
- [x] Implement the Elixir code for the data structures kata
- [x] Implement the Elixir code for the modeling kata
- [x] Implement the Elixir code for the remaining curriculum exercises
- [x] Add tests for the fundamentals operations
- [x] Add tests for the data structures kata
- [x] Add tests for the modeling kata
- [x] Add tests for the remaining curriculum exercises
- [x] Verify the initial Elixir backend with `mix test`

### Frontend

- [x] Lock in SolidJS as the frontend stack
- [x] Add Tailwind CSS to the frontend
- [x] Replace the default frontend starter with a project-specific landing page
- [x] Render kata Markdown files inside the SolidJS frontend
- [x] Add frontend navigation for browsing multiple katas
- [x] Add a cleaner landing page focused on course information
- [x] Add SPA-style per-kata views instead of a single long page
- [x] Add a live playground panel for each kata
- [x] Make playground examples execute through the real Elixir backend
- [x] Add a collapsible sidebar for the kata list
- [x] Add resizable and maximizable workspace sections
- [x] Verify the frontend with `npm run build`

### Learning content

- [x] Create the first kata in `exercises/01-fundamentals.md`
- [x] Create placeholder kata files for the remaining curriculum
- [x] Add a consistent kata template for every exercise section
- [x] Expand the remaining kata files into complete exercise specs

## Remaining scope

### Content system

- [ ] Add cross-links between agenda, todo, and kata content
- [ ] Add shared authoring guidance for future kata files

### Fundamentals implementation

- [ ] Add example commands or scripts for running the fundamentals kata end to end
- [x] Show fundamentals output or verification inside the frontend

### Core Redis curriculum

- [x] Create `02-data-structures.md`
- [x] Create `03-modeling.md`
- [x] Create a transactions kata covering `MULTI`, `EXEC`, and `WATCH`
- [x] Create a Lua scripting kata
- [x] Create a persistence and durability kata
- [x] Create a caching patterns kata
- [x] Create a Pub/Sub and Streams kata
- [x] Create an advanced Redis features kata

### Distributed Redis curriculum

- [x] Create a locks and coordination kata
- [x] Create a distributed locking kata
- [x] Create a reliability under failure kata
- [x] Create a replication and Sentinel kata
- [x] Create a clustering and sharding kata
- [x] Create a performance and observability kata
- [x] Create capstone scenario katas

### Backend growth

- [x] Add a backend API for real playground execution
- [ ] Add shared Elixir helpers for connecting to Redis across exercises
- [x] Add Elixir modules for each remaining implemented kata
- [x] Add Elixir tests for each remaining implemented kata
- [ ] Add PostgreSQL-backed exercises for shared-data coordination and Redis consistency flows
- [ ] Decide the structure for future backends beyond Elixir
- [ ] Add the next backend implementation when ready

### Frontend growth

- [x] Add support for rendering more kata files in the SolidJS app
- [x] Add a full exercise index and navigation state
- [x] Add frontend routing for direct kata links
- [ ] Improve markdown rendering coverage beyond the current basic parser
- [x] Add syntax highlighting or richer code block presentation
- [ ] Add frontend views for agenda and progress tracking

### Developer workflow

- [ ] Add shared scripts for setup, reset, and local development
- [ ] Add a root command or script to start backend, frontend, and infrastructure together
- [ ] Add linting and formatting workflows where useful
- [ ] Add CI checks for Elixir and frontend builds
- [ ] Add contribution notes for adding new katas or backends

### Documentation

- [ ] Expand the root `readme.md` with a fuller project overview
- [ ] Document the repository structure in more detail
- [ ] Document how the frontend discovers and renders kata files
- [ ] Document how to run each backend against the Docker services
- [ ] Add docs for Redis topology exercises such as Sentinel and Cluster

## Suggested build order

- [x] Fill out the remaining kata Markdown placeholders
- [x] Expand the remaining kata files into teachable exercises
- [x] Implement and test the Elixir fundamentals kata
- [x] Expand the frontend to browse multiple katas
- [x] Add the next Redis curriculum katas in order
- [x] Add distributed Redis scenarios and capstones
- [ ] Strengthen docs, scripts, and CI after the core flow is in place
