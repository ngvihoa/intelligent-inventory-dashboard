# Inventory Action Dashboard

A Manager can find aging stock and missing listing photos, then record a Proposed Action and review its history. [Engineering handoff (PDF)](docs/handoff.pdf) · [HTTP reference](docs/api.md) · [Product spec](docs/spec.md)

## Fresh clone

Use Node 24, pnpm 9.10.0 and Docker Compose v2 with Linux containers and `--wait`. From a clean checkout, open a shell without app environment overrides. Dependencies and public images need network access. The local demo needs no cloud account, SMTP provider or pre-existing secret.

```sh
pnpm install --frozen-lockfile
node scripts/local-env.mjs
docker compose up -d --wait
pnpm db:setup
pnpm dev
```

The Node command creates a private local configuration and refuses to overwrite an existing file. On Windows with a long checkout path, replace the install command with `pnpm --virtual-store-dir=node_modules/.pn --config.virtual-store-dir-max-length=40 install --frozen-lockfile`.

If the development ports are busy, use the [isolated walkthrough](docs/operations.md#fresh-clone-with-occupied-development-ports) in place of the Compose and startup commands.

Open http://localhost:3000 exactly as configured. Check `/api/ready` for database and auth readiness. Read the six-digit code at http://localhost:8025 (SMTP 1025). Use local credentials only on a trusted machine. Stop Vite with Ctrl+C and run `docker compose down` to retain the development volume on disk.

### Demo accounts

- `linh.nguyen@example.test` can review Mekong Mobility Can Tho and District 7.
- `minh.tran@example.test` can review Can Tho only.

Codes expire in five minutes with three guesses. Each address gets three sends per minute. Sessions last eight hours. An unknown address gets the same send response and cannot register.

`pnpm db:setup` runs `pnpm db:migrate` and `pnpm db:seed` on inventory (55432). Stable IDs keep three Vehicles on repeat runs and preserve revoked memberships. Fixtures include photo metadata only. For pagination with 500 Vehicles and local images use the [separate demo database](docs/demo-seed.md).

## Architecture and trade-offs

TanStack Start serves React and the oRPC API in one TypeScript application. Keeping modules together simplifies local startup and transactions but couples releases. Kysely migrations keep PostgreSQL semantics consistent across environments at the cost of running Docker. Email OTP depends on mailbox access. Every inventory operation checks current Dealership Membership independently.

See [architecture and operations](docs/operations.md), [database design](docs/database-design.md) and [decisions](docs/adr/).

## API

Open [Swagger UI](http://localhost:3000/api/v1/docs) or choose **API docs** in the header. Sign in on the dashboard in the same browser first. Under GET /dealerships choose **Try it out** and **Execute**, then copy an assigned ID into GET /inventory. POST requests record real decisions in the selected database.

Use same-origin JSON `POST /api/auth` to send and verify a code. With the session cookie, GET `/api/v1/dealerships`, then GET `/api/v1/inventory?dealershipId=<uuid>`. GET or POST `/api/v1/proposed-actions` to inspect or append decisions. Repeating a write appends another entry. Missing sessions return 401 and unassigned Dealerships return 403. See [request bodies, filters and errors](docs/api.md) and [live OpenAPI](http://localhost:3000/api/v1/openapi.json).

### Vehicle photos

The dashboard uses bundled model illustrations for the Camry and Civic fixtures. The Corolla demonstrates a missing listing photo. Choose a thumbnail in the inventory list to view larger images. GET `/api/v1/vehicle-photo` requires the session cookie and exactly one each of `dealershipId`, `vehicleId`, `photoId` and `variant` (thumbnail or full). Use the ordered photo IDs returned by inventory. The server verifies current membership and the Vehicle/photo relationship before sending WebP bytes or redirecting to a temporary signed URL. Do not share that URL. Missing local files return 404 and unauthorized scopes return 403.

## Verification

After the frozen install, run these commands from the root. On Linux add `--with-deps` to the browser install if system dependencies are missing.

```sh
pnpm exec playwright install chromium --only-shell
pnpm verify
```

The [PR workflow](.github/workflows/verify.yml) runs the same sequence. Reserve ports 55433, 1026, 8026 and 3195. Run one verification at a time per host. No .env is needed. The runner generates a secret, recreates only the inventory-qa project and removes it on exit. See [test order and troubleshooting](docs/operations.md) and [coverage strategy](docs/testing-strategy.md).

## Seven-minute demo

1. **0–1 min** Sign in as Linh with Mailpit off camera. Explain why authentication and Dealership Membership are separate.
2. **1–2 min** Find CT-2001 in Can Tho. Switch to District 7 and compare totals. Show Aging only and explain day 91 in the Dealership timezone.
3. **2–3 min** Reset filters, select Missing photos only and search Corolla. Open Q7-1002 and read the signal reason.
4. **3–5 min** Record Proposed with “Schedule photos”, then In progress with “Studio booked”. Reopen the Vehicle, compare author and timestamps, and confirm the stock status and price are unchanged.
5. **5–6 min** Narrow the window to show cards. Close the dialog with Escape and show focus returning to the review button.
6. **6–7 min** Sign out and sign in as Minh. Show the single Dealership. Request `/api/v1/inventory?dealershipId=00000000-0000-4000-8000-000000000011` in the same browser and explain the 403. Finish with the OpenAPI contract and the PR check.
