# 01 — Runnable application foundation and local services

**Status:** Implemented on `main`; acceptance verified on Windows. EOL is normalized to LF across operating systems.
**Source spec:** `docs/spec.md` — architecture, reliability, testing tools, fresh-clone acceptance.  
**Blocks:** 02, 03.

## Delivers

Create the TypeScript monorepo and TanStack Start application skeleton using the approved stack, with PostgreSQL/Kysely migrations, Docker Compose local services, health/readiness checks, and deterministic seed data for a Dealer Group, multiple Dealerships, provisioned Manager identities, Dealership Memberships, a shared Make/Model/Trim catalog, and representative Vehicles. Implement the Foundation-owned schema described in [`docs/database-design.md`](../database-design.md): `dealer_groups`, `dealerships`, auth-library user identities used as Managers, `dealership_memberships`, `makes`, `models`, `trims`, `vehicles`, and `vehicle_photos` metadata. Use Cloudflare R2 as the preferred object storage for vehicle photos and Make logos, but do not require R2 credentials or implement upload/view behavior in Foundation. Provide the schema seam/configuration boundary so storage integration can be added later. Foundation provides Mailpit for later email OTP work but does not implement authentication.

## Acceptance evidence

Run and record this ticket's checks before marking it complete:

- From a fresh clone, documented commands start the app, PostgreSQL, and Mailpit without external credentials; object storage credentials are not needed to run foundation setup.
- Versioned migrations and deterministic seeds produce a usable local dataset; rerunning setup does not duplicate or randomize it.
- Database readiness is observable, and health/readiness endpoints report application and database state.
- TypeScript, lint, format, and production build scripts exist in the package manifest and pass.
- Seed data includes no real manager credentials, OTP values, session secrets, or object storage credentials.
- The deterministic dataset includes catalog rows shared by all seeded Dealerships and Vehicles linked to catalog Trims.
- Vehicle photo rows contain only deterministic object keys/metadata; no image binaries are stored in PostgreSQL.
- Migrations enforce the documented primary keys, foreign keys, uniqueness constraints, and restrictive history-preserving deletion policy for Foundation-owned tables.
- Proposed Action tables are left to the later proposed-actions ticket; auth verification/session tables are owned by the selected auth library and authentication ticket.

## Scope

Repo scaffolding, app shell without product dashboard behavior, database/migration conventions, Compose services, seed, and operational health checks. Include the agreed foundation domain schema for Dealer Groups, Dealerships, memberships, Vehicles, shared Make/Model/Trim reference data, and vehicle photo metadata. No email OTP flow, object-storage integration, or inventory workflow implementation.
