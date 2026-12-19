# Ticket plan — Intelligent Inventory Dashboard

**Status:** Approved by the user on 2026-12-19; implementation is underway.
**Source:** Approved Scenario B scope in `docs/spec.md`, with the settled database design in `docs/database-design.md`.
**Implementation baseline:** `606d0a5` (Foundation and database design merged to `main`).

## Dependency graph

```mermaid
flowchart TD
  T1[01 App foundation and local services]
  T2[02 Manager authentication]
  T3[03 Dealership access and inventory signals]
  T4[04 Inventory API and OpenAPI contract]
  T5[05 Dashboard inventory review]
  T6[06 Proposed action history]
  T7[07 Responsive dashboard and action UI]
  T8[08 Integrated verification and operator docs]
  T1 --> T2
  T1 --> T3
  T2 --> T4
  T3 --> T4
  T4 --> T5
  T4 --> T6
  T5 --> T7
  T6 --> T7
  T7 --> T8
```

Tickets 02 and 03 may proceed in parallel after 01. Tickets 05 and 06 may proceed in parallel after 04. Ticket 07 integrates both UI flows. Each ticket is a reviewable vertical outcome; shared schema and API ownership is kept in the tickets that deliver the corresponding behavior.

## QA cadence

QA happens inside every ticket: its acceptance evidence must be produced before that ticket is considered complete. Ticket 08 is not the first QA stage; it runs the full integrated regression and fresh-clone/CI verification after the feature tickets are complete. If a ticket's required evidence fails, that ticket is not ready to unblock dependents.

## Ticket index

| ID | Outcome | Blocked by | Ticket |
|---|---|---|---|
| 01 | Runnable monorepo foundation, PostgreSQL, migrations and deterministic demo data | — | [01-foundation.md](01-foundation.md) |
| 02 | Provisioned manager can authenticate through one-time email OTP | 01 | [02-authentication.md](02-authentication.md) |
| 03 | Membership-scoped inventory rules and explainable actionable signals | 01 | [03-inventory-domain.md](03-inventory-domain.md) |
| 04 | Typed, documented inventory API enforcing manager scope | 02, 03 | [04-inventory-api.md](04-inventory-api.md) |
| 05 | Manager can browse, filter and paginate dealership inventory | 04 | [05-inventory-review.md](05-inventory-review.md) |
| 06 | Manager can append and retrieve attributed proposed-action history | 04 | [06-proposed-actions.md](06-proposed-actions.md) |
| 07 | Responsive, accessible dashboard integrates inventory and action workflows | 05, 06 | [07-dashboard-integration.md](07-dashboard-integration.md) |
| 08 | Fresh-clone demo, required automated checks, CI and challenge handoff docs | 07 | [08-release-evidence.md](08-release-evidence.md) |

## Approval boundary

The user approved this ticket plan separately from the product spec on 2026-12-19. GitHub issues #1–#8 track the approved work. Ticket #1's Foundation and database design are merged to `main`; its issue remains open until acceptance evidence is complete. Follow the dependency graph and acceptance evidence before marking dependent tickets complete.
