# 05 — Inventory browsing, filters, and pagination

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — manager workflow; inventory acceptance criteria.  
**Blocked by:** 04.

## Delivers

Build the signed-in inventory review experience: dealership selection, summary counts, inventory search/filter controls, clear aging and missing-photo reasons, and pagination that preserves dealership scope and active filters.

## Acceptance evidence

Run and record this ticket's component tests and focused browser journey before marking it complete:

- React Testing Library covers loading, empty, error, success, no-result, dealership selection, filters, and pagination interactions.
- UI displays Aging Vehicle and missing-photo reasons in text, not color alone; aging stock receives visual priority without implying an automatic recommendation.
- Switching dealerships only presents the Manager's memberships; unavailable access has a clear state.
- Playwright can sign in, select a dealership, filter inventory, and observe expected signal explanations.
- Desktop and narrow viewport layouts remain operable with keyboard-accessible controls.

## Scope

Inventory route and review components, client data integration, filters, summaries, and focused component/browser coverage. Proposed-action form/history is ticket 07.
