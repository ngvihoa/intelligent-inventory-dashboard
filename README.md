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
# Set BETTER_AUTH_SECRET in .env to a unique random secret (at least 32 characters).
docker compose up -d
pnpm db:setup
pnpm dev
```

The app runs at `http://localhost:3000`. Mailpit's web UI is at `http://localhost:8025`; SMTP listens on port `1025`. PostgreSQL listens on port `55432` with local-only development credentials from `.env.example`. Do not reuse these credentials outside local development.

For 500 realistic vehicles, follow the [Vietnamese demo inventory guide](docs/demo-seed.md). It uses a dedicated database and preserves the development fixtures.

The default fixture seed creates Mekong Mobility Group, two Dealerships, two provisioned Manager identities, Toyota/Honda Make/Model/Trim reference data, three Vehicles, Dealership Memberships, and photo metadata with object keys. It does not upload images or require Cloudflare R2 credentials.

## Manager sign-in

Use `linh.nguyen@example.test` and read the six-digit code in Mailpit. Set `BETTER_AUTH_URL` to the exact browser origin. Codes last five minutes with three attempts; each address can request three sends per minute. Sessions last eight hours. Sign-in never grants Dealership Membership.

`GET /api/auth` returns a Manager (id and name) or null under `manager`. Same-origin JSON POST accepts `{action: "send", email}`, `{action: "verify", email, code}` or `{action: "logout"}`. Success returns `{ok:true}`; send does not disclose registration or delivery. Errors use `{error}`: 400 invalid_input, 401 invalid_code, 403 forbidden, 429 rate_limited, 503 unavailable.

For integration checks, use a separate PowerShell session with Compose running and the local .env configured. The suite clears only authentication state in the dedicated test database.

```powershell
docker compose exec -T postgres createdb -U inventory inventory_test # once
$env:DATABASE_URL = 'postgres://inventory:inventory@127.0.0.1:55432/inventory_test'
pnpm db:setup
pnpm test:auth
```

## Database commands

```sh
pnpm db:migrate
pnpm db:seed
pnpm db:setup
```

The database package owns versioned Kysely migrations in `packages/database/src/migrations`. Seed writes use stable IDs and conflict handling so rerunning the seed does not duplicate rows.

## Health endpoints

- `GET /api/health` reports application liveness.
- `GET /api/ready` returns HTTP 503 if PostgreSQL is unavailable or authentication configuration is invalid. It does not probe SMTP delivery.

## Quality scripts

```sh
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
```

## Architecture and design

See [the approved product and architecture spec](docs/spec.md), [database design and ERD](docs/database-design.md), [testing strategy](docs/testing-strategy.md), and [ADRs](docs/adr/).

## Inventory API

Read the generated contract at [GET /api/v1/openapi.json](http://localhost:3000/api/v1/openapi.json). After OTP sign-in, send the session cookie with each request.

- `/api/v1/dealerships` lists current Dealership Memberships.
- `/api/v1/inventory?dealershipId=<uuid>&page=1&pageSize=25` returns Vehicles oldest first, signal reasons, photo IDs and the latest Proposed Action (newest timestamp, then greatest ID) or null. The response includes unfiltered Dealership totals (including sold Vehicles in the total) and Make/Model choices. Use `search` for literal case-insensitive stock number, Make, Model or Trim text (1-100 characters). Combine `status`, `makeId`, `modelId`, `agingOnly` and `missingPhotosOnly` once each. Flags accept literal `true` or `false`.

- `GET /api/v1/proposed-actions?dealershipId=<uuid>&vehicleId=<uuid>` returns 200 with an array (empty for no decisions), newest first by PostgreSQL timestamp then UUID descending. Each entry has `id`, `managerId`, current `managerName`, `status`, nullable `note` and UTC `createdAt`. The first entry matches inventory’s latest proposal.
- `POST /api/v1/proposed-actions` requires the configured application Origin, JSON content type and no query string. Example body follows.

```json
{"dealershipId":"00000000-0000-4000-8000-000000000011","vehicleId":"00000000-0000-4000-8000-000000000088","status":"proposed","note":"Review photos"}
```

Supply actual IDs from inventory. Each decision may use `proposed`, `in_progress`, `completed` or `dismissed` independently. Omit the note for null, or provide nonblank text of at most 1000 UTF-16 code units before trimming (valid Unicode without NUL). Extra fields are rejected. Each successful POST returns 200 with a new entry, even for identical replays. Check history before retrying an uncertain write. The session supplies the actor and PostgreSQL supplies the timestamp and ID. Membership and Vehicle scope are locked in the transaction. Migration 009 blocks UPDATE, DELETE and TRUNCATE on history. No Vehicle fields change.

Errors use `{error}` with 400 invalid_input, 401 unauthorized, 403 forbidden for both unknown and unassigned Dealerships or an invalid write Origin, 404 not_found for unknown routes or Vehicles outside the authorized scope and 500 internal_error. Empty pages return 200. Replays append a new decision without a 409 conflict.

Run `pnpm test:inventory` then `pnpm test:actions` and `pnpm test:api` after the sign-in integration commands above. Run suites sequentially because the API and auth tests reset the same test session tables. The API suite captures OTP delivery in-process and verifies real cookie sessions against Compose PostgreSQL.

## Inventory browser checks

With Compose running and the sign-in test environment above set to `inventory_test`, run the following after the API suite. Supply a unique local `BETTER_AUTH_SECRET` of at least 32 characters. Playwright starts the production build on 127.0.0.1:3195, uses local Mailpit, and removes its temporary Vehicles after the test. Run suites sequentially. Inventory, API and browser suites recover their own interrupted fixture changes in inventory_test before running. API and browser tests also clear test sessions, verifications and OTP limits. Normal seeding preserves revoked memberships.

```sh
pnpm exec playwright install chromium --only-shell
pnpm build
pnpm test:browser
```

The component suite runs as part of `pnpm test:inventory`. For demo seed regression use the separate `inventory_demo_test` database as described in the [demo guide](docs/demo-seed.md).
