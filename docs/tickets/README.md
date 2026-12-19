# Ticket plan — Intelligent Inventory Dashboard

**Status:** Draft for separate user approval; not approved for implementation.
**Source:** `docs/spec.md` (updated draft; requires approval before implementation).
**Repository baseline:** `399ec8b6c435518b800db04950b084f0a857f4bf`.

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

This plan requires its own approval. The approved spec does not approve this division or dependency graph. No tickets are published to GitHub and no implementation is authorized by this draft. Once approved, capture the exact plan file hash and approval in T3 task state before implementation; the repository currently lacks `.t3-workflow/project.json`, so task-state recording is unavailable until configured.
