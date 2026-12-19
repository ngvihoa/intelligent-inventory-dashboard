# Keyloop Scenario B — Inventory Action Dashboard

Foundation for a TypeScript full-stack monolith built with TanStack Start, PostgreSQL, and Kysely.

## Requirements

- Node.js 22 or newer
- pnpm 9 or newer
- Docker Compose

## Start locally

```sh
pnpm install
Copy-Item .env.example .env   # PowerShell; use cp .env.example .env on macOS/Linux
docker compose up -d
pnpm db:setup
pnpm dev
```

The app runs at `http://localhost:3000`. Mailpit's web UI is at `http://localhost:8025`; SMTP listens on port `1025`. PostgreSQL listens on port `55432` with local-only development credentials from `.env.example`. Do not reuse these credentials outside local development.

The deterministic seed creates Mekong Mobility Group, two Dealerships, two provisioned Manager identities, Toyota/Honda Make/Model/Trim reference data, three Vehicles, Dealership Memberships, and photo metadata with object keys. It does not upload images or require Cloudflare R2 credentials.

## Database commands

```sh
pnpm db:migrate
pnpm db:seed
pnpm db:setup
```

The database package owns versioned Kysely migrations in `packages/database/src/migrations`. Seed writes use stable IDs and conflict handling so rerunning the seed does not duplicate rows.

## Health endpoints

- `GET /api/health` reports application liveness.
- `GET /api/ready` checks PostgreSQL and returns HTTP 503 if the database is unavailable.

## Quality scripts

```sh
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
```

## Architecture and design

See [the approved product and architecture spec](docs/spec.md), [database design and ERD](docs/database-design.md), [testing strategy](docs/testing-strategy.md), and [ADRs](docs/adr/).
