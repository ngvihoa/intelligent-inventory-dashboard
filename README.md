# Intelligent Inventory Dashboard

Scenario B challenge implementation. The project is a TypeScript full-stack monolith built with TanStack Start and React, PostgreSQL, and Kysely.

## Local setup

Prerequisites: Node.js 24+, npm, and Docker Compose.

```sh
npm install
docker compose up -d postgres mailpit
```

Copy `.env.example` to `.env`, then start the app:

```sh
npm run dev
```

The application runs at `http://localhost:3000`. Mailpit's inbox UI is at `http://localhost:8025`; its SMTP endpoint is `localhost:1025`. PostgreSQL is available at `localhost:5432`. The Compose credentials and demo data are local challenge values only; do not reuse them outside local development.

To run the app container as well as the services, build and start Compose after applying migrations and seed from the host:

```sh
docker compose up --build
```

## Database foundation

PostgreSQL runs locally through Compose, and the app has a Kysely connection boundary plus a readiness check. The domain schema, migrations, and demo seed are intentionally deferred until the separate database design discussion is settled.

## Health checks

- `GET /api/health` reports application liveness without exposing runtime details.
- `GET /api/ready` checks PostgreSQL connectivity and returns HTTP 503 if the dependency is unavailable.

## Checks

- `npm run typecheck` runs TypeScript checking.
- `npm run lint` runs ESLint.
- `npm run format:check` checks Prettier formatting.
- `npm run build` creates the production build.
- `npm run check` runs the required static checks and build together.

The approved test levels and data-isolation rules are in [`docs/testing-strategy.md`](docs/testing-strategy.md). Further API, auth, and demo instructions will be completed by their owning tickets.
