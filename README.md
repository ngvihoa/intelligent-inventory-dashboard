# Inventory Action Dashboard

**Keyloop Scenario B · Backend** — Managers filter dealership stock, identify Vehicles held for more than 90 days and record Proposed Actions. A React dashboard exercises the REST API backed by PostgreSQL.

[System design](docs/system-design.md) · [PDF](docs/handoff.pdf) · [API reference](docs/api.md) · [500-vehicle dataset](docs/demo-seed.md)

## Run locally

Install Node.js 24, pnpm 9.10.0 and Docker Desktop with Linux containers (or Docker Engine with Compose supporting `--wait`). Start Docker. From the repository root, run each line in PowerShell, CMD or a POSIX shell.

```sh
pnpm install --frozen-lockfile
node scripts/local-env.mjs
docker compose up -d --wait
pnpm db:setup
pnpm dev
```

Skip the second line if `.env` already exists. Compose starts PostgreSQL and Mailpit. The last two commands migrate and seed three Vehicles, then start the app.

Open [localhost:3000](http://localhost:3000). Sign in as `linh.nguyen@example.test` (two dealerships) or `minh.tran@example.test` (Can Tho only). Read the code in [Mailpit](http://localhost:8025). [Swagger UI](http://localhost:3000/api/v1/docs) uses the same browser session.

Stop the app with Ctrl+C, then run `docker compose down`. For port conflicts or Windows setup, see [troubleshooting](docs/operations.md#startup-checks).

## Build and test

```sh
pnpm build
pnpm exec playwright install chromium --only-shell
pnpm verify
```

[CI](.github/workflows/verify.yml) runs the same verification, including a production build, Vitest, React Testing Library, static checks and Chromium against isolated PostgreSQL and Mailpit.

## AI Collaboration Narrative

I split the work into reviewable tickets and gave AI agents explicit rules for stock age, dealership access and action history. I checked the output against boundary tests, real PostgreSQL queries and browser journeys, then requested an independent Gemini review.

One Linux CI run lost keyboard focus after a viewport change. I kept the assertion and made Playwright wait for the new layout. I also verified that a simulated cleanup failure could no longer hide the original test failure. [Review evidence](https://github.com/ngvihoa/intelligent-inventory-dashboard/pull/19#issuecomment-7900133237)
