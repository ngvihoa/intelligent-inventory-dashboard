# 01 — Runnable application foundation and local services

**Status:** Approved scope, implementation in progress.  
**Source spec:** `docs/spec.md` — architecture, reliability, testing tools, fresh-clone acceptance.  
**Blocks:** 02, 03.

## Delivers

Create the TypeScript monorepo and TanStack Start application skeleton using the approved stack, with PostgreSQL/Kysely connection plumbing, Docker Compose local services, and health/readiness checks. Domain schema, migrations, and deterministic seed data are deferred to the separate database design follow-up.

## Acceptance evidence

Run and record this ticket's checks before marking it complete:

- From a fresh clone, documented commands start the app, PostgreSQL, and Mailpit without external credentials.
- PostgreSQL starts through Compose and the app can establish readiness against it.
- Database readiness is observable, and health/readiness endpoints report application and database state.
- TypeScript, lint, format, and production build scripts exist in the package manifest and pass.
- No real manager credentials or magic-link tokens are present in logs or committed seed values.

## Scope

Repo scaffolding, app shell without product dashboard behavior, PostgreSQL/Kysely connection plumbing, Compose services, and operational health checks. Domain schema, migrations, and seed wait for the separate DB design follow-up. No authentication or inventory workflow implementation.
