# Vietnamese demo inventory

Use a separate PowerShell session in the repository root with the dependencies installed, local .env configured and Docker Compose running. The existing development database keeps its three fixtures. Create the dedicated demo database once, then point both the seed and application at it in this session.

```powershell
docker compose exec -T postgres createdb -U inventory inventory_demo
$env:DATABASE_URL = 'postgres://inventory:inventory@127.0.0.1:55432/inventory_demo'
pnpm db:migrate
pnpm db:seed demo --seed 42 --size 500 --date 2026-12-20
pnpm dev
```

Omit the date for today's Vietnam calendar date. Dates from 2026 through 2099 are supported by this catalog. Defaults are seed 42 and 500 vehicles. Use 1–10,000 vehicles and an unsigned 32-bit seed. Pin all three inputs and install from the lockfile for repeatable business values. Audit timestamps vary. For a demo matching today's live signals, omit the date. The reference date controls generation only.

Upsert refreshes the requested vehicle IDs. Reducing size leaves excess vehicles in place. To replace the generated vehicles with a smaller set, keep the demo URL above and run the following command.

```powershell
pnpm db:seed demo --size 100 --reset
```

Reset deletes only vehicles marked demo_seeded in the local demo database. Shared catalog entries, accounts, memberships, branches and external vehicles survive. Foreign key dependencies or an unrelated vehicle ID collision roll back the transaction. Do not mix the fixture and demo profiles. The CLI requires the exact local URL. No storage credentials or network lookups are needed to generate data.

## Access matrix

Use the email OTP in Mailpit. Append @example.test to each local part.

| Local part | Assigned dealerships |
| --- | --- |
| linh.nguyen | District 7, Can Tho |
| minh.tran | Can Tho |
| manager3 | District 7 |
| manager4 | Thủ Đức |
| manager5 | Bình Dương |
| manager6 | All four Mekong Mobility branches |
| manager7 | Hà Nội |
| manager8 | Hải Phòng |
| manager9 | Đà Nẵng |
| manager10 | Nha Trang |
| manager11 | Hà Nội, Hải Phòng |
| manager12 | All four Horizon Auto branches |

Branch contacts and street numbers are fictional. The [government directory](https://xaydungchinhsach.chinhphu.vn/danh-sach-3321-don-vi-hanh-chinh-cap-xa-tai-34-tinh-thanh-sau-sap-xep-sap-nhap-119250710102358656.htm) provides geographic context. Branch names can retain familiar local names.

## Check the results

At the example inputs expect 350 new and 150 used vehicles, with 425 in stock, 50 reserved and 25 sold. Compare the first two aging pages as Minh in Can Tho, then request District 7 and expect denial. Linh can access both. The inventory service tests exercise this before the dashboard is available.

At the reference date the generator places 100 vehicles beyond 90 days including sold stock. Active signals exclude sales. The planned photo counts include 75 vehicles without photos. No demo objects have been uploaded yet, so all 475 active vehicles currently qualify for missing photos. Only test fixtures use synthetic photo metadata.

[Catalog JSON](../packages/database/catalog.json) contains manufacturer reference links at Make level. Trim tuples contain name, model year, simulated reference price in millions of VND, transmission, drivetrain, fuel type, displacement in cc and battery capacity in kWh. References are market examples, not a certified year-by-year price or specification feed. Recheck source details when refreshing a variant.

## Automated verification

Create each dedicated test database once. Skip createdb for databases already present. Use a separate terminal from the app.

```powershell
docker compose exec -T postgres createdb -U inventory inventory_demo_test
$env:DATABASE_URL = 'postgres://inventory:inventory@127.0.0.1:55432/inventory_demo_test'
pnpm db:migrate
pnpm test:seed

docker compose exec -T postgres createdb -U inventory inventory_test
$env:DATABASE_URL = 'postgres://inventory:inventory@127.0.0.1:55432/inventory_test'
pnpm db:setup
pnpm test:inventory
pnpm test:auth
pnpm typecheck
pnpm check
```

The seed suite replaces its own demo stock in inventory_demo_test. The fixture profile can also be run explicitly with `pnpm db:seed test` against inventory_test. The auth suite requires local Mailpit.
