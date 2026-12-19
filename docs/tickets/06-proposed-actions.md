# 06 — Append-only proposed-action history API

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — proposed action workflow; reliability; acceptance criteria.  
**Blocked by:** 04.

## Delivers

Allow an authenticated Manager to append a Proposed Action for an authorized Vehicle with status and note, and retrieve the vehicle's history with actor and timestamp. A new proposal never overwrites earlier decisions or automatically changes vehicle price/status.

## Acceptance evidence

Run and record this ticket's database/API tests before marking it complete:

- PostgreSQL schema and transaction preserve append-only history and actor attribution.
- API tests prove valid append/read, validation errors, unauthenticated denial, and cross-dealership write/read denial.
- Persistence test confirms action history remains available after database connection restart.
- History is returned in a documented deterministic order; duplicate/replay behavior is defined and tested where applicable.
- No action operation mutates price or inventory fields.

## Scope

Proposed Action domain/persistence, scoped API procedures, validation, documented contract, and database/API coverage. No action UI.
