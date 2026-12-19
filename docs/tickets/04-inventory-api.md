# 04 — Typed inventory API and OpenAPI contract

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — architecture; API contract acceptance.  
**Blocks:** 05, 06. **Blocked by:** 02, 03.

## Delivers

Expose authenticated oRPC REST/OpenAPI operations to list a manager's dealerships and query a selected dealership's inventory with pagination, filters, actionable signals, and latest proposal summary when available. Enforce the documented error contract at the API boundary.

## Acceptance evidence

Run and record this ticket's API integration checks before marking it complete:

- OpenAPI output documents auth expectations, input validation, success shapes, not-found/forbidden outcomes, and relevant conflict behavior.
- API integration tests cover valid inventory queries, invalid filters/pagination, unauthenticated access, and direct cross-dealership reads.
- Every query resolves the authenticated Manager's membership; requested dealership ID is treated only as requested scope.
- Tests run against the dedicated Compose PostgreSQL database, not SQLite or mocked persistence.

## Scope

oRPC procedures, input/output schemas, OpenAPI generation/serving, error mapping, and API integration tests using tickets 02 and 03. No UI.
