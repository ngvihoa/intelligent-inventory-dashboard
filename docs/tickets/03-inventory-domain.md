# 03 — Membership-scoped inventory and actionable signals

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — main workflows; reliability; acceptance criteria.  
**Blocks:** 04. **Blocked by:** 01.

## Delivers

Implement dealership membership authorization and inventory domain rules. Every inventory read/write is scoped using the authenticated Manager's memberships. Derive Aging Vehicle status from the documented business-date rule (>90 days) and expose explainable missing-photo signals.

## Acceptance evidence

Run and record this ticket's focused domain and PostgreSQL integration checks before marking it complete:

- Domain tests cover 89, 90, and 91 days and timezone/date boundaries for the chosen rule.
- PostgreSQL integration tests show assigned dealerships are accessible and unassigned dealerships are denied, including a browser-supplied dealership ID.
- Missing-photo signal is derived from persisted photo data and includes a human-readable reason.
- Inventory query path applies dealership scope, filters, and pagination in SQL rather than loading the whole dealership dataset.
- Database constraints protect membership integrity.

## Scope

Dealership Membership and Vehicle persistence/query rules, domain signal calculation, manager-to-dealership authorization service, filters/pagination primitives, and focused tests. No transport endpoint or dashboard.
