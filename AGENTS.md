# Agent guidance

## Read the project context

- For product behavior, scope, acceptance criteria, and approved technology choices, read [`docs/spec.md`](docs/spec.md).
- For domain language, read [`GLOSSARY.md`](GLOSSARY.md). Use its terms consistently in code, API fields, and user-facing copy.
- For durable architecture decisions, read [`docs/adr/`](docs/adr/). Record a new ADR only for a consequential choice with real alternatives and a meaningful reason to remember it.
- For frontend layout, tokens, and component patterns, read [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).
- For test levels, boundaries, and test data rules, read [`docs/testing-strategy.md`](docs/testing-strategy.md).
- Treat [`research/`](research/) as assessment research and reference material, not application source code.

## Keep the architecture understandable

- Build a modular full-stack monolith. Keep domain rules separate from HTTP handlers, database access, and React components.
- Scope every inventory read and write through the signed-in manager's dealership memberships. A dealership identifier supplied by the browser is a requested scope, never proof of permission.
- Keep proposed actions append-only and attributable to the manager who recorded them.
- Use PostgreSQL through the approved query/migration layer. Keep schema changes in versioned migrations and keep seed data deterministic.
- Validate external input at the API boundary and return the documented error contract. Do not log credentials, session secrets, or magic-link tokens.

## Make changes reviewable

- Follow the approved spec. If a change materially expands or alters it, present the revised scope for approval before implementing it.
- Add or update focused automated coverage for behavior changed, especially aging boundaries, dealership isolation, and action history.
- Use the scripts defined by the repository's package manifest once the app scaffold exists; do not document or invent commands before they exist.
- Keep documentation close to its owner: product terms in `GLOSSARY.md`, architecture rationale in `docs/adr/`, behavior and acceptance in `docs/spec.md`, and UI rules in `DESIGN_SYSTEM.md`.
- Prefer small, end-to-end changes that can be run and reviewed independently.
