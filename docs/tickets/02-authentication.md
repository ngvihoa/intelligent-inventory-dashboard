# 02 — Provisioned manager email OTP authentication

**Status:** Draft; requires ticket-plan approval.  
**Source spec:** `docs/spec.md` — users and access; acceptance criteria.  
**Blocks:** 04. **Blocked by:** 01.

## Delivers

Implement passwordless email OTP sign-in for provisioned Managers, using Mailpit locally and a replaceable email adapter. Public self-registration is disabled. A valid code creates an authenticated session; it does not create Dealership Membership. Apply expiry, attempt limits, and send rate limits; do not log OTPs or session secrets.

## Acceptance evidence

Run and record this ticket's focused domain/API integration checks before marking it complete:

- Provisioned Manager requests a code and receives it through the configured adapter; local delivery is inspectable in Mailpit.
- Unknown identity receives no usable sign-in code and cannot create an account or gain dealership access.
- Expired, incorrect, over-attempted, and previously consumed codes fail safely; valid codes are single-use.
- Session handling and OTP values are not logged; auth delivery errors are logged without secrets.
- Vitest/API integration coverage proves valid, unknown, expired, incorrect, replayed, rate-limited, and delivery-failure cases against PostgreSQL/Compose.

## Scope

Auth domain/service and integration with the selected auth library's OTP/session persistence, boundary validation, email adapter, and focused automated coverage. No dashboard UI beyond the minimal sign-in route/state needed to exercise this flow.
