# System design · Inventory Action Dashboard

## Scope and assumptions

Scenario B delivers a REST API and a React dashboard. Managers filter stock by make, model or age. The dashboard reads current data on load, filtering and pagination. Refresh to see another Manager’s decisions.

Aging starts at midnight on day 91 in the Dealership’s timezone. Arrival is day zero. Reserved Vehicles qualify. The missing-photo signal applies when there are no photo records. Sold Vehicles leave both signals.

## Architecture

```mermaid
flowchart LR
  UI[React dashboard or Swagger UI] -->|HTTP / session cookie| API[TanStack Start]
  API -->|OTP| Auth[Better Auth]
  Auth -->|SMTP| Mail[Mailpit locally]
  Auth --> DB[(PostgreSQL)]
  API -->|REST| Service[oRPC and inventory services]
  Service -->|Session check| Auth
  Service -->|Kysely| DB
  Service -->|Authorized photo| Images[Local files or R2]
```

## Data flow

1. Better Auth verifies the email code for a provisioned account. Mailpit captures local email. The browser receives a session cookie. Signing in grants no Dealership Membership.
2. Protected requests resolve the session through Better Auth. oRPC validates inventory filters and the service checks active membership. PostgreSQL returns a scoped page, totals and photo IDs. The service computes calendar-day signals. A separate HTTP handler checks photo access before returning bytes or a short-lived URL.
3. For a write, the server checks the origin and locks membership and Vehicle scope in a transaction. PostgreSQL timestamps the new entry. History is append-only, ordered by timestamp then ID. After an uncertain response, read history before retrying.

## Data integrity

A Manager may work at several Dealerships. A session proves identity. Each inventory read or write checks the active membership for the requested Dealership. A Dealer Group does not grant access to all its Dealerships.

Two composite foreign keys tie each Proposed Action to a membership and a Vehicle. Both keys include the same Dealership ID. A decision cannot refer to a Vehicle at another Dealership.

## Protecting action history

1. One transaction locks the active membership with `FOR SHARE` and the Vehicle with `FOR KEY SHARE`. A trigger checks active membership on insert. The session supplies the author. PostgreSQL supplies the ID and timestamp.
2. Revoking access sets `revoked_at` on the membership. The next request loses access while the author of each earlier decision remains identifiable.
3. A database trigger rejects updates, deletes and truncation of history. The `proposed_actions_latest` index orders entries per Vehicle by timestamp and ID. A proposal leaves price and stock status unchanged.

## Technology choices

A TypeScript modular monolith lets one team release React and the REST API together. TanStack Start routes HTTP requests. oRPC and Zod connect input validation to the OpenAPI contract. One deployment simplifies delivery, but all modules restart and scale together.

Kysely keeps SQL explicit and type-checked. PostgreSQL provides row locks and relational constraints. Using it locally makes integration tests realistic at the cost of running a database container.

Better Auth owns sessions and email verification. The application owns Dealership access. A storage adapter keeps image bytes outside PostgreSQL so files can move from local disk to R2 without changing Vehicle records.

## Operations and growth

Auth and inventory endpoints return a request ID. Unexpected inventory failures log the ID and HTTP method. Health checks report liveness. Readiness checks database connectivity and authentication configuration. Neither probe verifies email delivery.

## Observability plan

Track request volume, p95 latency and error rate by route. Correlate slow requests with traces through membership checks and SQL. Alert on sustained readiness failures. Probe SMTP delivery separately. Exclude codes, session cookies and signed URLs from telemetry.

## Build for the future

- **Maintainability.** Keep aging and proposal rules independent of React and HTTP. Replace storage through the adapter without changing business rules.
- **Performance.** Inspect search, summary counts and latest-action lookups with `EXPLAIN (ANALYZE, BUFFERS)` on disposable data. Test cursor pagination if deep offsets dominate. Keep the stock date and ID as a stable sort key.
- **Reliability.** Measure failures before adding a queue. If delivery blocks sign-in, limit retries and discard expired codes.
- **Scalability.** Test multiple instances with shared image storage and a database connection budget. Extract a module only if it needs independent scaling or failure isolation.

## Security boundaries

Only provisioned accounts can sign in. Hashed email codes expire in five minutes with three attempts. PostgreSQL limits sends to three per email per minute. Sessions expire after eight hours without renewal.

A session cookie identifies the Manager. The server validates the request origin for writes and rejects client-supplied authors. The photo endpoint checks the Dealership, Vehicle and photo together before serving WebP bytes or a short-lived URL.

## GenAI in design

I asked AI to identify ambiguous requirements and compare architecture and database options. I chose a single deployment and made two decisions explicit in the spec. Aging begins on day 91. Signing in does not grant access to a Dealership.

I converted these decisions into boundary tests and checked that revoking a membership blocks an existing session. During release review, Gemini identified a cleanup error that could hide a failed test. I verified that the revised runner reports the original failure before teardown. The [independent QA report](https://github.com/ngvihoa/intelligent-inventory-dashboard/pull/19#issuecomment-7900133237) covers that earlier revision.

See the [data model](database-design.md), [architecture decisions](adr/) and [test strategy](testing-strategy.md).
