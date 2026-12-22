# Architecture and operations

## Request path

React renders a table or cards from the same inventory response. TanStack Start routes session requests to Better Auth and inventory requests to oRPC. Input validation rejects unknown fields. The service resolves the signed-in Manager and checks active Dealership Membership before reading or writing through Kysely. Revoking access preserves earlier authorship.

Stock age counts calendar dates from day zero in the Dealership timezone. Aging begins at local midnight on day 91. Reserved Vehicles remain eligible. Sold Vehicles leave both signals and stop aging on the sale date. A missing historical sale timestamp leaves final age unknown.

PostgreSQL locks membership and Vehicle scope when recording a Proposed Action. Append-only history makes repeated decisions auditable but requires checking an ambiguous write before retrying. Shared catalog data reduces duplication. External photo files avoid database bloat, with separate recovery for interrupted writes. See [storage recovery](demo-seed.md).

## Startup checks

- Run commands from the directory containing `docker-compose.yml` and `package.json`. Check `node -v`, `pnpm -v`, `docker info`, `docker compose version` and `docker compose config --quiet`. If Docker cannot connect, start Docker Desktop and wait for the Linux engine. Use a Compose version supporting `up --wait`.
- If pnpm is missing, run `npm install -g pnpm@9.10.0`. If PowerShell blocks script shims, use `npm.cmd` and `pnpm.cmd` or run the same commands in CMD. For long Windows paths, use `pnpm --virtual-store-dir=node_modules/.pn --config.virtual-store-dir-max-length=40 install --frozen-lockfile`.
- `node scripts/local-env.mjs` creates a random local secret once. If the file already exists, check it against `.env.example` without overwriting credentials. Clear stale shell overrides. Use `http://localhost:3000` as the exact browser and authentication origin.
- `docker compose ps` should show healthy postgres (55432) and mailpit (1025 and 8025). Check `docker compose ls` for a second checkout using those ports. An orphan warning can refer to an older app container. Check the running services before removing anything.
- Keep port 3000 free for the app. Run `pnpm db:setup` and `pnpm dev` separately from Compose. On later starts use `docker compose up -d --wait`, then `pnpm dev`. Apply new migrations with `pnpm db:migrate`.
- Verification reserves 55433, 1026, 8026 and 3195. On Linux, install missing browser dependencies with `pnpm exec playwright install --with-deps chromium --only-shell`.

## Fresh clone with occupied development ports

Follow the README install and .env generation steps. Port 3000 must still be free. For a disposable walkthrough, replace the development startup commands with the following in PowerShell. Use a new clone and stop this stack before verification. This uses the same fixtures and Mailpit on separate ports.

```powershell
docker compose -p inventory-walk -f compose.test.yml up -d --wait
$env:DATABASE_URL='postgres://inventory:inventory@127.0.0.1:55433/inventory_test'
$env:SMTP_HOST = '127.0.0.1'
$env:SMTP_PORT = '1026'
pnpm db:setup
pnpm dev
```

Open [the dashboard](http://localhost:3000) and read the code in [Mailpit on port 8026](http://127.0.0.1:8026).

## Confirm access boundaries

As linh.nguyen@example.test, select District 7. Open Q7-1001 and record an action. Reload, select District 7 again and reopen the same Vehicle to check history.

Sign out and use minh.tran@example.test. Only Can Tho should be available. A [District 7 inventory request](http://localhost:3000/api/v1/inventory?dealershipId=00000000-0000-4000-8000-000000000011) must return HTTP 403.

## Stop before verification

Press Ctrl+C, run the command below and close this shell. The disposable database is removed. Verification reuses these ports.

```sh
docker compose -p inventory-walk -f compose.test.yml down
```

## Regression order

The runner reserves ports 55433, 1026, 8026 and 3195. It waits for both containers and stops at the first failed command.

- On inventory_demo_test, `pnpm db:migrate` precedes `pnpm test:seed` for catalog, media and deterministic demo data.
- On inventory_test, `pnpm db:setup` migrates and seeds fixtures. Run `pnpm test:auth`, `pnpm test:inventory` (including React Testing Library), `pnpm test:actions` and `pnpm test:api` serially because they share fixtures and session state.
- Run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm check` and `pnpm build`. Finally `pnpm test:browser` starts the production server on 127.0.0.1:3195 and exercises Mailpit OTP, access denial, filtering, pagination and history in Chromium.

## Capturing evidence

Set QA_LOG_DIR and QA_SCREENSHOTS to separate absolute directories outside the checkout for per-command logs and signed-in desktop/mobile captures. Use a new directory per revision. Keep evidence private and inspect it for secrets before sharing. After interruption run `docker compose -p inventory-qa -f compose.test.yml down` before retrying.

## Diagnosis

Check `docker compose ps` and /api/ready for startup failures. For missing email, verify the exact browser origin, SMTP port and recipient in Mailpit. Readiness does not test delivery. Never log codes, cookies or secrets.

For a slow list, record the filter, page, dataset size and repeated request timings. Compare median and p95 with PostgreSQL EXPLAIN (ANALYZE, BUFFERS) on the corresponding SELECT in a disposable database. Inspect scans, row estimates and sorts before adding indexes or caching. Local timings cannot establish production capacity.

## Regenerate the handoff

The checked-in PDF needs no runtime dependency. To rebuild it from the root with Python 3.12, install ReportLab with `python -m pip install reportlab` and run `python scripts/handoff.py`. The desktop capture in `docs/assets/handoff/` uses an isolated 500-vehicle demo at 1024 × 800. The 390 × 844 mobile history capture uses the dedicated Chromium test fixtures at `7097888`. Capture the mobile test with `QA_SCREENSHOTS`. Check both images for sensitive data. Render and inspect each page after rebuilding.
