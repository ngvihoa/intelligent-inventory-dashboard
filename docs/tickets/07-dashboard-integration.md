# 07 — Responsive dashboard and proposed-action workflow

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — main workflows and responsive/accessibility acceptance.  
**Blocked by:** 05, 06.

## Delivers

Integrate inventory review with a vehicle detail/action panel that shows current proposal and append-only history, and provides an explicit form to record a new Proposed Action. Align the app shell and interaction details with `DESIGN_SYSTEM.md`.

## Acceptance evidence

Run and record this ticket's component and end-to-end workflow checks before marking it complete:

- Manager can open a Vehicle, understand its actionable signals, submit status and note, and see the new entry with author/time plus prior entries.
- Success, validation failure, and API failure are communicated without losing unrelated inventory context.
- UI copy makes clear that a proposal records a decision and does not automatically reprice or modify the Vehicle.
- RTL covers action form validation, submission, and history states; Playwright covers the end-to-end append-and-read flow.
- Wide layout uses a readable table; narrow layout uses focused vehicle cards/detail; keyboard focus, labels, and reduced-motion behavior meet the design guidance.

## Scope

Dashboard integration, action form/history UI, responsive behavior, accessible states, and end-to-end workflow coverage. No new domain/API behavior beyond fixing gaps required by this workflow.
