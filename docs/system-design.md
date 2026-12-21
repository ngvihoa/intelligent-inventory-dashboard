# System design · Inventory Action Dashboard

## Scope and assumptions

Scenario B focuses on the backend. A Manager needs to find aging Vehicles and leave an attributable decision. The dashboard requests current data on load, filter changes and pagination. Refresh to see another Manager’s latest writes. There is no live push channel.

Stock starts at day zero. Aging begins at local midnight on day 91 in the Dealership timezone. Reserved Vehicles qualify. Sold Vehicles leave active signals. A Proposed Action records intent and never changes a price or stock status.

## Architecture

```mermaid
flowchart LR
  UI[React dashboard or Swagger UI] -->|HTTP / session cookie| API[TanStack Start]
  API -->|OTP| Auth[Better Auth]
  Auth -->|SMTP| Mail[Mailpit locally]
  Auth --> DB[(PostgreSQL)]
  API -->|REST| Service[oRPC and inventory services]
  Service -->|Kysely| DB
  Service -->|Authorized photo| Images[Local files or R2]
```

## Data flow

1. Better Auth verifies the email code for a provisioned account. Mailpit captures local email. The browser receives a session cookie. Signing in grants no Dealership Membership.
2. The API validates filters and checks the Manager’s current membership. PostgreSQL returns a scoped page, totals and photo IDs. The service computes calendar-day signals. The photo endpoint rechecks scope before returning bytes or a short-lived URL.
3. For a write, the server checks the origin and locks membership and Vehicle scope in a transaction. PostgreSQL timestamps the new entry. History is append-only, ordered by timestamp then ID. After an uncertain response, read history before retrying.

## Technology choices

TypeScript and TanStack Start keep React and the API in one release. oRPC and Zod connect validation to OpenAPI. Kysely gives typed queries and versioned migrations while retaining SQL control. PostgreSQL provides relational constraints and transactional writes. The trade-off is a local database service and coupled releases. Media storage stays replaceable and separate from relational data.

## Operations and growth

Today the API returns a request ID and logs unexpected failures with that ID. Health checks report liveness and readiness checks cover database connectivity and auth configuration. SMTP delivery needs a separate check. Never record OTPs, cookies or signed URLs.

For production, track request volume, p95 latency and error rate per route. Trace slow requests through membership checks and SQL using the request ID. Alert on sustained readiness failures. These metrics and traces are proposed instrumentation.

Pages are bounded and sorted by stock date and ID. At higher volume, measure filtered counts, deep offsets and latest-action lookups with EXPLAIN ANALYZE on disposable data. Consider cursor pagination if deep offsets dominate. Avoid caching authorization decisions across revocations.

## GenAI in design

I used AI to turn Scenario B into a glossary, explicit assumptions, architecture decisions and a dependency-ordered ticket plan. I reviewed the distinction between identity and membership and made the day-90 boundary and immutable history testable before accepting implementation work.

I used independent review to challenge the handoff. A reviewer caught development port instructions copied into the isolated walkthrough. I separated the two paths and checked the regenerated PDF and a fresh clone. The design record distinguishes implemented controls from future monitoring work.

See the [data model](database-design.md), [architecture decisions](adr/) and [test strategy](testing-strategy.md).
