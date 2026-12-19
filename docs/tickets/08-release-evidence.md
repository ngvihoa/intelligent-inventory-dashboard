# 08 — Fresh-clone verification and challenge handoff

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — challenge deliverables; testing tools; acceptance criteria.  
**Blocked by:** 07.

## Delivers

Complete end-to-end verification and operator-facing documentation for the runnable challenge. Configure GitHub Actions to run required checks against the same Compose-backed services, document setup/API/test/demo instructions, and generate a human-readable PDF from approved documentation.

This ticket performs final integrated regression after each prior ticket has passed its own acceptance checks; it does not defer all QA until the end.

## Acceptance evidence

- Fresh-clone walkthrough succeeds using only documented commands, seeded demo identities, and local services.
- Vitest domain/API, React Testing Library, Playwright, typecheck, lint, format, and production build are represented in repeatable local scripts and required GitHub Actions checks.
- CI provisions an isolated test database and Mailpit, applies migrations/seeds, runs checks, and reports failures clearly.
- README describes architecture/trade-offs, local setup, demo accounts, API behavior, tests, and a 5–10 minute demo script.
- PDF is generated from the approved project documentation and inspected for readable page layout.
- Optional k6 smoke test may be included only if functional checks pass and its modest profile/thresholds are stated; it is not a release blocker.

## Scope

Integration fixes, CI workflow, README and API/setup documentation, PDF generation/inspection, and final challenge demonstration notes. No deployment or publishing actions.
