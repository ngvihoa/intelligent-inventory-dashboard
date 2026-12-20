# Inventory database design

This document records the agreed provisional relational model for the challenge. PostgreSQL and Kysely remain the approved database and query/migration choices. Authentication tables are owned by the selected auth library; business tables are owned by the application. This is a design record, not a migration specification.

## Scope and ownership

- One application database is assumed. No cross-application tenant key or shared-database protocol is introduced.
- Dealer Groups contain Dealerships, but access is granted per Dealership through Dealership Membership. Group membership does not imply access to every Dealership.
- Make, Model, and Trim form one canonical catalog shared across Dealer Groups and Dealerships.
- Manager is the authenticated person. Do not create a separate `managers` table for this challenge; business relationships reference the auth library's user identity.
- Vehicle photos and Make logos are stored in object storage. PostgreSQL stores metadata and object keys, never image bytes.
- Actionable Signals (aging and missing photos) are derived from vehicle dates and photo rows, not persisted as separate records.

## Business tables

All IDs are generated primary keys (UUID is recommended). All event timestamps use `timestamptz` in UTC. `created_at`/`updated_at` are included where mutable records need them.

| Table | Fields and constraints |
|---|---|
| `dealer_groups` | `id` PK, `name` NOT NULL, `created_at`, `updated_at` |
| `dealerships` | `id` PK, `dealer_group_id` FK NOT NULL, `name` NOT NULL, `timezone` NOT NULL (IANA timezone), `created_at`, `updated_at` |
| `dealership_memberships` | `id` PK, `manager_id` FK to auth user NOT NULL, `dealership_id` FK NOT NULL, nullable `revoked_at`, `created_at`; UNIQUE (`manager_id`, `dealership_id`) |
| `makes` | `id` PK, `name` NOT NULL UNIQUE, nullable `logo_object_key`, `created_at`, `updated_at` |
| `models` | `id` PK, `make_id` FK NOT NULL, `name` NOT NULL, `created_at`, `updated_at`; UNIQUE (`make_id`, `name`) |
| `trims` | `id` PK, `model_id` FK NOT NULL, `name` NOT NULL, `created_at`, `updated_at`; UNIQUE (`model_id`, `name`) |
| `vehicles` | `id` PK, `dealership_id` FK NOT NULL, nullable `trim_id` FK, `stock_number` NOT NULL, nullable `vin`, nullable `registration`, `stocked_on` DATE NOT NULL, `status` NOT NULL, `created_at`, `updated_at`; UNIQUE (`dealership_id`, `stock_number`); VIN uniqueness policy remains a product/data decision |
| `vehicle_photos` | `id` PK, `vehicle_id` FK NOT NULL, `object_key` NOT NULL UNIQUE, `sort_order` NOT NULL, nullable `content_type`, nullable `byte_size`, `created_at`; index (`vehicle_id`, `sort_order`) |
| `proposed_actions` | `id` PK, `dealership_id` NOT NULL, `vehicle_id` NOT NULL, `manager_id` NOT NULL, `status` NOT NULL, nullable `note`, `created_at`; composite FKs described below |

Suggested Vehicle `status` values are `in_stock`, `sold`, and `archived`. Retain vehicles with action history by changing status rather than deleting them. Suggested Proposed Action `status` values are `proposed`, `in_progress`, `completed`, and `dismissed`. Proposed Actions are append-only: a later decision is a new row, not an update to an earlier decision.

### Referential integrity and deletion

- `proposed_actions (vehicle_id, dealership_id)` references `vehicles (id, dealership_id)`.
- `proposed_actions (manager_id, dealership_id)` references `dealership_memberships (manager_id, dealership_id)`.
- These composite references prevent an action from being recorded for a vehicle at a Dealership where its Manager has no membership. The application must still authorize every request and write the action transactionally.
- Prefer restrictive deletion for Dealer Groups, Dealerships, Vehicles, catalog rows in use, and auth users referenced by history. Archive business records instead. Revoke access by setting `dealership_memberships.revoked_at` to the current timestamp. Historical proposals retain their membership reference. See [ADR 0006](adr/0006-membership-revocation.md).
- Deleting a Vehicle may cascade its photo metadata only if storage cleanup is performed reliably; action history must block deletion or the Vehicle must be archived. Object deletion is an external side effect and should not be assumed atomic with PostgreSQL.

## Authentication tables

The auth library owns its user, session, verification/OTP, and any required account tables. Their precise names and columns are generated from the selected library/version and are intentionally not duplicated here. `dealership_memberships.manager_id` references that library's stable user primary key. OTP sign-in must disable self-registration, use short expiry and limited attempts, and rate-limit sending. Never log OTP values or session secrets.

## Date and signal semantics

- `vehicles.stocked_on` is a PostgreSQL `date`, interpreted using the Dealership's IANA timezone for business-date calculations.
- An Aging Vehicle is held for more than 90 calendar days: exactly 90 days is not yet beyond the threshold; 91 days is.
- Missing-photo signal is derived when a Vehicle has no associated `vehicle_photos` rows.
- The dashboard should return optimized thumbnails in inventory results and load full-size photos only on the Vehicle detail view. Object storage/CDN choice is deployment configuration; start with Cloudflare R2 unless the hosting organization standardizes on another provider.

## ERD

```mermaid
erDiagram
    AUTH_USERS ||--o{ DEALERSHIP_MEMBERSHIPS : has
    AUTH_USERS ||--o{ PROPOSED_ACTIONS : records
    DEALER_GROUPS ||--|{ DEALERSHIPS : operates
    DEALERSHIPS ||--o{ DEALERSHIP_MEMBERSHIPS : grants_access
    DEALERSHIPS ||--o{ VEHICLES : stocks
    DEALERSHIPS ||--o{ PROPOSED_ACTIONS : scopes
    MAKES ||--|{ MODELS : defines
    MODELS ||--|{ TRIMS : offers
    TRIMS o|--o{ VEHICLES : classifies
    VEHICLES ||--o{ VEHICLE_PHOTOS : has
    VEHICLES ||--o{ PROPOSED_ACTIONS : receives

    AUTH_USERS {
        string id PK
        string email
    }
    DEALER_GROUPS {
        uuid id PK
        string name
    }
    DEALERSHIPS {
        uuid id PK
        uuid dealer_group_id FK
        string name
        string timezone
    }
    DEALERSHIP_MEMBERSHIPS {
        uuid id PK
        string manager_id FK
        uuid dealership_id FK
        timestamp revoked_at
        timestamp created_at
    }
    MAKES {
        uuid id PK
        string name UK
        string logo_object_key
    }
    MODELS {
        uuid id PK
        uuid make_id FK
        string name
    }
    TRIMS {
        uuid id PK
        uuid model_id FK
        string name
    }
    VEHICLES {
        uuid id PK
        uuid dealership_id FK
        uuid trim_id FK
        string stock_number
        string vin
        date stocked_on
        string status
    }
    VEHICLE_PHOTOS {
        uuid id PK
        uuid vehicle_id FK
        string object_key UK
        int sort_order
    }
    PROPOSED_ACTIONS {
        uuid id PK
        uuid dealership_id FK
        uuid vehicle_id FK
        string manager_id FK
        string status
        string note
        timestamp created_at
    }
```

`AUTH_USERS` is shown as an external/auth-library-owned table. OTP and session tables are omitted from the business ERD because their schema is library-managed.

## Deliberate future extensions

- The Make/Model/Trim catalog is included now. A vehicle-entry workflow, external catalog source, aliases, localization, and market-validity dates are future work unless challenge scope explicitly adds them.
- If applications later share this database, define data ownership and read/write contracts before adding application-specific tenant keys or shared integration mechanisms.
- Image transformations, signed URL policy, retention, and CDN cache tuning depend on the deployed storage provider and observed access patterns.

## Spec alignment to resolve before implementation

The approved spec currently says email magic links and does not mention Make/Model/Trim or external object storage. The decisions in this document supersede those implementation assumptions for the design discussion, but the spec should be revised and approved before implementation proceeds.
