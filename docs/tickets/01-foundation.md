# 01 — Runnable application foundation and local services

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — architecture, reliability, testing tools, fresh-clone acceptance.  
**Blocks:** 02, 03.

## Delivers

Create the TypeScript monorepo and TanStack Start application skeleton using the approved stack, with PostgreSQL/Kysely migrations, Docker Compose local services, health/readiness checks, and deterministic seed data for a dealer group, multiple dealerships, managers, memberships, and representative vehicles.

## Acceptance evidence

Run and record this ticket's checks before marking it complete:

- From a fresh clone, documented commands start the app, PostgreSQL, and Mailpit without external credentials.
- Versioned migrations and deterministic seeds produce a usable local dataset; rerunning setup does not duplicate or randomize it.
- Database readiness is observable, and health/readiness endpoints report application and database state.
- TypeScript, lint, format, and production build scripts exist in the package manifest and pass.
- No real manager credentials or magic-link tokens are present in logs or committed seed values.

## Scope

Repo scaffolding, app shell without product dashboard behavior, database/migration conventions, Compose services, seed, and operational health checks. No authentication or inventory workflow implementation.
