# Vietnamese demo inventory seed v1

This extends [the inventory spec](../spec.md) for the branch based on PR #13. Three fixtures cannot demonstrate realistic filtering, pagination or dealership differences. A Manager needs varied stock across assigned dealerships. A developer needs to reproduce that inventory without breaking the small authentication and inventory test fixtures.

## Profiles and reproducibility

- Keep the test profile isolated with the existing three vehicles, photo fixtures, accounts and membership expectations. Share persistence code with the demo profile.
- Default demo size is 500 vehicles. Accept a configurable size, random seed and reference date (default to the current Vietnam calendar date). With identical inputs and pinned dependencies, reproduce the same business data, IDs and relationships offline. Use Vietnamese Faker as a development dependency for synthetic names and domain generators for VIN, stock number, mileage and prices.
- Upsert by stable identity in a transaction. Repeating the same run must not duplicate records. Explicit reset replaces only demo-owned records on a verified local demo database. Refuse unknown targets and preserve unrelated records, shared accounts, memberships and action history. Abort if dependencies prevent safe removal.
- Preserve existing sign-in accounts and their access split. Provision 12 Managers across 8 Dealerships with single and multiple memberships. Keep an unassigned dealership for denial checks. Use fictional names, safe contact details and example.test email addresses.
- Mekong Mobility Group covers District 7, Thu Duc, Can Tho and Binh Duong. Horizon Auto Group covers Hanoi, Hai Phong, Da Nang and Nha Trang. Use recognizable branch names and fictional street addresses with verified current administrative names. Vary inventory size, brands and segments by location.

## Data model

Use versioned Kysely migrations and matching types. Preserve existing rows. Use TypeScript literal unions and PostgreSQL CHECK constraints for enumerated values.

| Owner | Fields and PostgreSQL types |
| --- | --- |
| Dealership | address text, phone varchar(20), email varchar(255) |
| Trim | model_year smallint, fuel_type varchar(24), transmission varchar(24), body_type varchar(24), drivetrain varchar(8), engine_displacement_cc integer and battery_capacity_kwh numeric(6,2) nullable where inapplicable, seat_count smallint |
| Vehicle | manufacture_year smallint, condition varchar(16), mileage_km integer, exterior_color and interior_color varchar(50), asking_price, original_asking_price and acquisition_cost bigint in whole VND, sold_at nullable timestamptz |

- Distinguish same-named Trims by Model and model year. Keep manufacture year separate. Use null registration for unregistered new vehicles.
- condition values are new and used. Existing status values are constrained to in_stock, reserved and sold. Only sold vehicles have sold_at. Stop counting their age on the dealership-local sale date and exclude them from active aging and missing-photo signals and filters. Reserved vehicles remain eligible.
- fuel_type supports petrol, diesel, hybrid, plug_in_hybrid and electric. transmission supports manual, automatic, cvt, dct and single_speed. drivetrain supports fwd, rwd, awd and 4wd.
- body_type supports sedan, hatchback, suv, crossover, mpv, pickup, coupe, convertible, wagon and van.

## Demo distribution and catalog

Research public manufacturer sources for the Vietnamese market. Commit source links and a Zod-validated JSON catalog targeting about 15 Makes, 50–70 Models and 100–150 Trims. Cover mass-market, luxury and electric vehicles. Validate before writes. Keep technical configurations consistent with source data. Label prices and business distributions as simulated.

- At 500 vehicles generate 350 new and 150 used, with 425 in stock, 50 reserved and 25 sold. Weight popular vehicles more heavily. Relate mileage to condition and age. Derive original price from Trim reference price, age and mileage. Vary discounts with stock age, retain some unchanged prices and allow occasional clearance prices below cost. Never reprice live stock automatically.
- Target 175, 125, 100, 60, 30 and 10 vehicles in the respective 0–30, 31–60, 61–90, 91–120, 121–180 and 181–365 day bands at the reference date or sale. Include active examples at 89, 90 and 91 days. Scale allocations for other sizes.
- Plan 0, 1–3, 4–7 and 8–12 photos for 15%, 20%, 40% and 25% respectively. Bias missing photos toward recent arrivals and include aging stock with no photos. Keep this plan separate from persisted Vehicle Photos until objects exist. During this phase all active demo vehicles without stored photos correctly trigger the missing-photo signal. The 15% target applies to the plan only.

## Acceptance and scope

Use Vitest to check determinism, distributions, catalog validation, coherent dates, pricing and specifications. Exercise migrations, constraints, repeated upserts, reset safeguards, rollback, membership isolation, sold signals and filtered pagination on dedicated local PostgreSQL test data. Verify the existing auth and inventory suites with the test profile. Document supported scripts, demo accounts, access matrix, configuration, reset boundaries and QA examples.

Defer R2 uploads and delivery to a later phase of this PR. Exclude Proposed Action fixtures, live feeds, API endpoints and UI changes.
