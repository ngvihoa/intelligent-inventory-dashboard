# Testing strategy

Run `pnpm verify` for the isolated Compose regression. The API suites in `src/server/api/tests` share a PostgreSQL database and reset sessions between files, so Vitest runs files sequentially. Each Playwright journey signs in independently through Mailpit.

## Test levels and ownership

| Level | Tool | What belongs here | Dependencies |
|---|---|---|---|
| Domain unit | Vitest | Pure rules: aging classification, signal derivation, validation, authorization decisions, action status rules | No database, network, or UI; use fixed inputs and a fixed clock/date |
| Application/service | Vitest | Use-case orchestration, membership-scoped reads/writes, error mapping, transaction boundaries | Stub external email adapter only; exercise real domain logic |
| Persistence/API integration | Vitest + oRPC caller/HTTP boundary + PostgreSQL | Kysely queries/migrations, constraints, transactions, pagination/filtering, API validation and error contract, persisted action history, auth token lifecycle | Dedicated Compose test PostgreSQL and Mailpit; never SQLite or mocked repository for persistence claims |
| Component | React Testing Library + Vitest | User-visible states and interactions: dealership switching, filters, pagination, action form/history, loading/empty/error/success | Mock the API boundary where useful; do not mock the component being tested or assert implementation details |
| Browser end-to-end | Playwright Test, Chromium | A few complete critical journeys through the running app: sign-in through Mailpit, dealership switching, unauthorized direct request, signals/filtering, append and read action | Compose test environment, real PostgreSQL, Mailpit, deterministic isolated seed |
| Static checks | TypeScript, lint, format, production build | Type safety and repository consistency | Separate from behavioral tests; a passing test suite is not a substitute |
| Optional smoke/load | k6 | Modest API smoke profile after functional behavior passes | Document workload and latency/error thresholds; report as local measurement only |

## Coverage by component

### Domain rules

- Test the exact `> 90 days` boundary at 89, 90, and 91 days; include date/timezone boundary cases using the documented business-date rule.
- Test missing-photo signal derivation and explainable reason text; cover vehicles with complete and partial/no photo data as the domain model defines it.
- Test invalid status/note inputs and any state transition rules without involving HTTP or React.
- Use table-driven cases for boundary matrices and fixed dates instead of relying on the machine clock.

### Authorization and application services

- Test an authenticated Manager with one and multiple Dealership Memberships, and a Manager with no membership.
- Verify requested dealership IDs never grant access by themselves. Exercise both reads and writes for assigned and unassigned dealerships.
- Test unauthenticated, forbidden, and not-found outcomes as separate cases where the API contract distinguishes them.
- Keep access checks in application/domain-facing services; handlers should map validated transport input to those services rather than reimplement policy.

### Persistence and API

- Follow an HTTP request from TanStack registration in `src/routes/api/` to handlers in `src/server/api/`. The v1 handler delegates JSON operations to the oRPC router, image responses to `vehicle-photos.server.ts`, and OpenAPI and Swagger to `src/server/docs/`. Shared request checks and errors live in `src/server/middleware/`.
- Exercise the handler directly in integration tests. Use Playwright against the built server to catch broken route registration, including health and readiness probes.

- Run migrations and integration tests against the dedicated PostgreSQL Compose test database. Reset test data deterministically and keep it isolated from development seed data.
- Verify constraints and transaction behavior that matter to dealership membership and append-only Proposed Action history.
- Test invalid request schemas at the boundary, pagination/filter behavior, documented success/error shapes, and direct cross-dealership API calls.
- For email OTPs, cover provisioned and unknown identities, valid use, expiration, replay, and delivery failure. Assert secrets are not exposed in responses/log assertions.
- For Proposed Actions, prove actor/timestamp attribution, append/read ordering, persistence after reconnect/restart, and that vehicle price/status is not changed.
- Do not mock Kysely/repositories in tests whose claim is about SQL, constraints, transactions, or persistence.

### UI and browser journeys

- Prefer accessible queries (`getByRole`, label, and visible text) in React Testing Library; assert what a Manager can see and do rather than component internals.
- For data-driven UI, cover loading, empty, error, success, no search results, no dealership access, expired sign-in link, and failed action save as applicable to the component.
- Keep browser tests few and high value. Use deterministic seed fixtures and assert signal reason text and action history, not styling implementation details.
- The browser suite must include the full critical flow from email OTP through dashboard and Proposed Action append/read, plus a direct unauthorized dealership attempt.

## Test data, isolation, and reliability

- Use deterministic fixture builders and a fixed clock for time-sensitive cases. Avoid random values unless seeded and reproducible.
- Each test owns its data and must not rely on execution order. Reset the dedicated test database between suites or isolate by transaction where safe.
- Never point destructive test reset logic at the development or deployed database. Test configuration should fail closed if the target is not clearly the test database.
- Keep local and CI checks aligned: the same required scripts and Compose services should run in both places.
- Tests should assert externally meaningful behavior and the relevant security boundary, not duplicate every implementation line.

## Ticket completion rule

Every ticket must run and record its focused acceptance checks before it unblocks dependents. The final integration ticket runs the complete required suite, static checks, fresh-clone walkthrough, and CI verification; it is a final regression gate, not the first QA pass. k6 is optional and must not block the functional acceptance path.
