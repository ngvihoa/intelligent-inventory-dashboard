# Inventory Action Dashboard

**Keyloop Scenario B · Backend**

Managers can filter a Dealership's inventory by make, model and stock age. The dashboard highlights Vehicles in stock for more than 90 days. Managers can record a Proposed Action and see who proposed it and when. The REST API stores that history in PostgreSQL.

[System design](docs/system-design.md) · [PDF](docs/handoff.pdf) · [API reference](docs/api.md) · [500-vehicle dataset](docs/demo-seed.md)

## Run locally

Install Node.js 24, pnpm 9.10.0 and Docker Desktop with Linux containers (or Docker Engine with Compose supporting `--wait`). Start Docker. From the repository root, run each line in PowerShell, CMD or a POSIX shell.

```sh
pnpm install --frozen-lockfile
node scripts/local-env.mjs
docker compose up -d --wait
pnpm db:setup
pnpm dev
```

Skip the second line if `.env` already exists. Compose starts PostgreSQL and Mailpit. The last two commands migrate and seed three Vehicles, then start the app.

Open [localhost:3000](http://localhost:3000). Sign in as `linh.nguyen@example.test` (two dealerships) or `minh.tran@example.test` (Can Tho only). Read the code in [Mailpit](http://localhost:8025). [Swagger UI](http://localhost:3000/api/v1/docs) uses the same browser session.

Stop the app with Ctrl+C, then run `docker compose down`. For port conflicts or Windows setup, see [troubleshooting](docs/operations.md#startup-checks).

## Build and test

```sh
pnpm build
pnpm exec playwright install chromium --only-shell
pnpm verify
```

[CI](.github/workflows/verify.yml) runs the same verification, including a production build, Vitest, React Testing Library, static checks and Chromium against isolated PostgreSQL and Mailpit.

## AI Collaboration Narrative

I used AI to challenge assumptions, compare designs and implement one task at a time. I decided which trade-offs to accept and what evidence a change needed before it could ship.

🔵 My decisions · 🟢 AI agent · 🟠 Automated checks · 🟣 Independent Gemini review

```mermaid
flowchart TB
    subgraph discovery["1 · Discovery and clarification"]
        direction LR
        questions["Identify ambiguities<br/>in Scenario B"] --> rules["Define aging, access<br/>and action semantics"] --> scope["Approve scope and<br/>acceptance criteria"]
    end

    subgraph design["2 · Architecture and planning"]
        direction LR
        compare["Compare stacks<br/>and data models"] --> stack["Choose TypeScript and<br/>a modular monolith"]
        compare --> data["Choose PostgreSQL<br/>and design the ERD"]
        stack --> record["Record the spec,<br/>glossary and ADRs"]
        data --> record
        record --> plan["Split work into tasks<br/>by dependency"]
    end

    subgraph implementation["3 · AI-guided implementation"]
        direction LR
        brief["Set task scope and<br/>AGENTS.md rules"] --> code["Implement a slice<br/>from SQL to API"] --> tests["Add boundary and<br/>access tests"] --> diff["Inspect the diff<br/>and open a draft PR"]
    end

    subgraph verification["4 · Verification and independent review"]
        direction LR
        local["PostgreSQL, Mailpit<br/>and Playwright"] --> ci["Build and test on<br/>GitHub Actions"]
        ci --> review["Review the full diff<br/>against the spec"] --> qa["Rerun QA from a fresh<br/>clone at the same SHA"]
    end

    subgraph delivery["5 · Refinement and delivery"]
        direction LR
        assess{"Check findings against<br/>the spec and test logs"} -->|Defect| fix["Fix the cause and<br/>add a regression check"]
        assess -->|All findings addressed| approve["Approve the verified<br/>commit for release"]
        approve --> ship["Ship and confirm<br/>the remote SHA"]
    end

    discovery --> design --> implementation --> verification --> delivery
    fix -->|Recheck the new SHA| verification

    style discovery fill:transparent,stroke:#8794a5
    style design fill:transparent,stroke:#8794a5
    style implementation fill:transparent,stroke:#8794a5
    style verification fill:transparent,stroke:#8794a5
    style delivery fill:transparent,stroke:#8794a5

    classDef human fill:#e0efff,stroke:#3673af,color:#12365a
    classDef agent fill:#dcf5ed,stroke:#21836c,color:#104b3d
    classDef check fill:#fff0cc,stroke:#b67b16,color:#61410a
    classDef independent fill:#eee6ff,stroke:#8056be,color:#45266e
    class rules,scope,stack,data,plan,brief,diff,assess,approve human
    class questions,compare,record,code,tests,fix,ship agent
    class local,ci check
    class review,qa independent
```

**How I guided the work.** I asked the agent to turn ambiguous requirements into testable examples. A Vehicle is still within the threshold on day 90 and becomes aging at midnight on day 91 in its Dealership's timezone. Recording an action must leave its price and stock status unchanged.

**Why I chose this design.** A modular monolith let me ship React and the REST API together while keeping business rules separate from HTTP handlers. I chose PostgreSQL over SQLite for local development so I could test membership constraints and transaction locking against the same database engine.

**How I checked the result.** I checked that revoking membership blocks an existing session, then used Mailpit and Chromium to verify sign-in and action history through the dashboard.

<details>
<summary><strong>Two findings that changed the implementation</strong></summary>

| Evidence | Decision and verification |
|---|---|
| Linux CI lost keyboard focus after a viewport change. | I kept the focus assertion. The agent made Playwright wait for the new layout before interacting. The [Linux rerun](https://github.com/ngvihoa/intelligent-inventory-dashboard/actions/runs/50717351211) passed. |
| Gemini found that a Compose teardown error could hide the original test failure. | The agent logged the original failure before cleanup and preserved a failing exit code. I checked both failures together and requested [independent verification on the revised commit](https://github.com/ngvihoa/intelligent-inventory-dashboard/pull/19#issuecomment-7900133237). |

</details>

[Agent instructions](AGENTS.md) · [Spec](docs/spec.md) · [Glossary](GLOSSARY.md) · [Architecture decisions](docs/adr/) · [Data model](docs/database-design.md) · [Task plan](docs/tickets/README.md) · [Test strategy](docs/testing-strategy.md)
