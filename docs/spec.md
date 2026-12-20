# Keyloop Scenario B — Inventory Action Dashboard

**Status:** Draft for review  
**Scope:** One-week coding challenge; backend and frontend both functional, with backend as the main emphasis.

## User problem

Dealership managers need a clear view of stock that may need attention and a way to record what they decided to do. The application should demonstrate a realistic multi-dealership workflow while remaining small enough to complete, explain, and run locally during the challenge.

## Users and access

- Managers sign in by entering a one-time code (OTP) delivered to their email. The code authenticates the manager; it does not create dealership access.
- Manager accounts and dealership memberships are provisioned by seed/admin setup. Public self-registration is disabled.
- A dealer group contains one or more dealerships. A manager may have access to one or multiple dealerships.
- Every inventory query and action write is scoped to a dealership the authenticated manager belongs to. Requests for unassigned dealerships are denied.
- Local email delivery is captured by Mailpit. Production email delivery is provided through a replaceable adapter; enterprise SSO remains a future integration.
- Manager identities and dealership memberships are provisioned. Email OTP sign-in must not enable public self-registration.

## Demo inventory and sales

The [demo photo specification](tickets/demo-photos.md) supersedes the initial photo distribution and storage deferral. The [demo inventory specification](tickets/demo-inventory-seed.md) defines the separate seed profiles and catalog. Reserved stock remains eligible for active signals. Sold vehicles leave both signal filters and stop accruing days on their local sale date. Historical sales without a timestamp have unknown final age.

## Main workflows

1. A manager enters an email address, receives a one-time code, submits it, and lands in the dashboard.
2. The manager selects one of their dealerships and reviews its inventory, with filters for stock status and useful vehicle attributes.
3. The dashboard surfaces vehicles held for more than 90 days and listings missing photos as actionable signals. It shows the reason for each signal and gives aging stock visual priority.
4. The manager records a proposed action for a vehicle, including status, note, actor, and timestamp. New proposals append to history; they do not silently overwrite earlier decisions.
5. The manager can review the latest proposal and its history. The application records decisions but does not automatically change prices or vehicle records.

## Challenge deliverables

- Runnable full-stack application with a usable responsive dashboard, sign-in flow, dealership switching, inventory review, and proposed-action history.
- PostgreSQL database schema, versioned migrations, realistic deterministic seed data, and Docker Compose local services.
- Documented REST/OpenAPI contract exposed through oRPC, including success and error responses.
- Automated tests covering domain boundaries, persistence/API behavior, authorization across dealerships, email OTP behavior, and representative frontend flows.
- Markdown engineering documentation under `/docs`, including architecture decisions, local setup, API behavior, and test instructions. Generate a human-readable PDF from the approved documentation when implementation is complete.
- A 5–10 minute demonstration video showing the challenge workflows and explaining the main design choices.

## Architecture and technology decisions

- One TypeScript monorepo and a modular full-stack monolith; one deployable application with domain-focused modules and clear UI, application, and persistence boundaries.
- React with TanStack Start and TanStack Router for the web application; Tailwind CSS, `tailwind-merge`, and shadcn/ui for the interface.
- oRPC for typed REST/OpenAPI endpoints shared by frontend and backend.
- PostgreSQL in local and deployed environments, started locally through Docker Compose; Kysely for typed SQL access and migrations.
- Email OTP for passwordless authentication, seeded/provisioned manager identities, no public registration, and dealership membership checks for authorization.
- A shared Make → Model → Trim catalog lives in PostgreSQL. Vehicles may reference a Trim when known; catalog rows are shared across Dealer Groups and Dealerships. The catalog is included for domain correctness and future vehicle-entry workflows; an external catalog feed is out of scope.
- Store vehicle photos and Make logos in Cloudflare R2 object storage, not as binary data in PostgreSQL. Store object keys and image metadata in the database; use thumbnails in inventory lists and load full-size images on vehicle detail views. Keep the storage adapter replaceable so deployment policy can change the provider without changing domain records.
- The agreed relational model, field-level design, constraints, ownership, deletion behavior, date semantics, and ERD are documented in [`docs/database-design.md`](database-design.md). This is the implementation reference for the database schema and migrations.
- No microservices in this challenge. Revisit extraction only when independent scaling, deployment cadence, ownership, or fault isolation creates a measurable need.

## Reliability, performance, maintainability, and observability

- Use database constraints and transactions for membership integrity and action-history writes.
- Paginate inventory results and apply dealership scope and filters in database queries. Avoid loading an entire dealership inventory into the browser.
- Count calendar days from stocked_on (day zero) to the current date in the dealership timezone. A vehicle becomes aging at local midnight on day 91, regardless of daylight saving changes.
- Validate all request inputs at the API boundary, return documented errors, and deny access by default.
- Emit structured server logs with request correlation identifiers. Include health/readiness checks for application and database connectivity, and log auth delivery failures without logging sign-in tokens.
- Keep domain rules independent of transport and persistence details where practical, and organize code around inventory, dealership access, authentication, and proposed actions.
- Do not claim production-scale capacity from a challenge demo. Document how to measure query latency and identify future scaling pressure before adding caches, queues, or service splits.

## Testing tools and execution

- **Vitest** runs unit tests for domain rules, date/aging boundaries, validation, authorization decisions, and application services. It also runs API integration tests against the real PostgreSQL test database rather than SQLite or mocked persistence.
- **React Testing Library** checks important component interactions and user-visible states without coupling tests to component internals.
- **Docker Compose test profile** provides a dedicated PostgreSQL database and Mailpit instance for repeatable local tests. Test data is isolated from development seed data and reset deterministically.
- **Playwright Test** runs browser end-to-end scenarios in Chromium: request and consume an email OTP from Mailpit, switch dealerships, verify cross-dealership denial, filter aging/missing-photo inventory, and append/read an action.
- **Static quality gates** run TypeScript type checking, linting, formatting checks, and production build separately from behavioral tests.
- Run the same test commands locally and in CI. If the repository is hosted on GitHub, use GitHub Actions on pull requests; no hosted test service is needed. The CI provider remains contingent on the repository host.
- A small **k6** API smoke/load script is optional after functional tests pass. Use a stated, modest test profile and explicit latency/error thresholds; report it as a local challenge measurement, not a production capacity guarantee.
- Prefer the standard test pyramid: many fast domain/service tests, focused real-database/API tests, and a small number of high-value browser journeys. Do not add a separate test-management platform, visual-regression service, or cross-browser matrix unless a demonstrated need appears.

## Acceptance criteria

- A fresh clone can start the app, PostgreSQL, and local email catcher using documented commands; migrations and seed data produce a usable demo without external credentials.
- A seeded manager can request an email OTP and authenticate with it; an unknown/unprovisioned identity cannot gain access, and expired, incorrect, over-attempted, or reused codes fail safely.
- A manager sees only assigned dealerships and their inventory. Tests verify that both reads and writes reject cross-dealership access, including direct API calls.
- Inventory supports pagination and filters; aging classification tests cover 89, 90, and 91 days against the chosen `> 90 days` rule, including timezone/date boundaries.
- Missing-photo signals are visible and explainable. The interface communicates why a vehicle was flagged and does not imply an automatic price adjustment.
- A manager can append a proposed action with status and note, see who recorded it and when, and retrieve prior actions after a database restart.
- API contract documents authentication expectations, validation failures, not-found/forbidden outcomes, and conflict handling where applicable.
- Automated checks cover normal cases, boundary cases, invalid input, duplicate/replayed actions where relevant, database persistence, authorization, and key UI states (loading, empty, error, success).
- Vitest, React Testing Library, and Playwright suites run against a dedicated Docker Compose test environment; the documented CI workflow runs the same required checks.
- Dashboard remains usable at desktop and mobile widths, with keyboard-accessible controls and clear status labels.
- Logs and health/readiness endpoints help diagnose request failures and database unavailability without exposing credentials, OTP values, or session secrets.
- README documents architecture, trade-offs, local setup, seeded demo accounts, tests, and the short demo script.

## Out of scope

- Production dealer integrations, vehicle feed synchronization, or live Keyloop APIs.
- Automatic repricing, market-value recommendations, or AI-generated actions.
- Public account registration, password authentication, SMS authentication, enterprise SSO/SCIM, and advanced admin user management.
- Multi-region deployment, microservices, event streaming, caching, or production load guarantees.
- Native mobile applications or a fully branded production design system.

## Open implementation detail

The specific authentication package and email-sending library/provider are implementation choices. The approved behavior is passwordless email OTP, local email capture through Mailpit, provisioned manager identities without public self-registration, and an adapter boundary for a future provider or enterprise identity integration.
