# 02 — Provisioned manager email-link authentication

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — users and access; acceptance criteria.  
**Blocks:** 04. **Blocked by:** 01.

## Delivers

Implement passwordless one-time email-link sign-in for provisioned Managers, using Mailpit locally and a replaceable email adapter. Public self-registration is disabled. A valid link creates an authenticated session; it does not create Dealership Membership.

## Acceptance evidence

Run and record this ticket's focused domain/API integration checks before marking it complete:

- Provisioned Manager requests a link and receives it through the configured adapter; local delivery is inspectable in Mailpit.
- Unknown identity receives no usable sign-in link and cannot create an account or gain dealership access.
- Expired and previously consumed links fail safely; valid links are single-use.
- Session handling and link secrets are not logged; auth delivery errors are logged without tokens.
- Vitest/API integration coverage proves valid, unknown, expired, replayed, and delivery-failure cases against PostgreSQL/Compose.

## Scope

Auth domain/service, persistence for one-time tokens and sessions, boundary validation, email adapter, and focused automated coverage. No dashboard UI beyond the minimal sign-in route/state needed to exercise this flow.
