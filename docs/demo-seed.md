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

At the reference date the generator places 100 vehicles beyond 90 days including sold stock. Active signals exclude sales. The default 500 vehicles have 75 without photos, 175 with one and 250 with two. Five of the 75 are sold, leaving 70 active missing-photo signals. Only test fixtures use synthetic photo metadata.

[Catalog JSON](../packages/database/catalog.json) contains manufacturer reference links at Make level. Trim tuples contain name, model year, simulated reference price in millions of VND, transmission, drivetrain, fuel type, displacement in cc and battery capacity in kWh. References are market examples, not a certified year-by-year price or specification feed. Recheck source details when refreshing a variant.

## Image storage

The default local adapter writes under `~/.keyloop/inventory-demo`, outside the public directory. The repository includes [84 illustrative photos and 15 logos](../packages/database/assets/README.md) with per-file attribution. No downloads or cloud keys are needed after dependency installation. Run the demo seed above to populate a new machine. Storage settings must be consistent for the application and seed.

To use Cloudflare R2, create a private Standard bucket named `keyloop-inventory`. In [R2 API Tokens](https://developers.cloudflare.com/r2/api/tokens/), grant Object Read & Write to that bucket only. Set these variables in your local environment or ignored root .env file.

- `MEDIA_STORAGE=r2`
- `R2_ACCOUNT_ID` from the Cloudflare dashboard
- `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` from the S3 section of the same token

Run the same demo seed with the same inputs. Never commit credentials or log signed URLs. A configured R2 error stops the seed. To return to local storage set `MEDIA_STORAGE=local` and rerun the seed. Only the selected target is synchronized. Keep independent databases for deployments using different data or storage.

Each target gets 15 Make logos and 675 image pairs. Original keys use `vehicles/{vehicleId}-{slot}.webp` with slots 1 and 2. Thumbnail keys end in `-thumb.webp`. Logos use `makes/{make}.webp` in lowercase. Inventory queries expose ordered photo IDs. The service checks the signed-in Manager's Dealership Membership and the Vehicle and photo IDs before reading local bytes or signing a five-minute URL. A signed URL is a temporary bearer credential. Dashboard delivery is a later ticket.

The seed verifies writes before committing photo metadata. A retry with identical inputs skips matching hashes. PostgreSQL rollback cannot undo object writes. After interruption, rerun with identical inputs before switching seeds. After a successful commit the seed removes obsolete demo photo pairs from the selected storage only. If cleanup itself fails or the process stops after commit, unreferenced objects may remain. Check metadata before any manual removal. Never clear an entire bucket to recover a seed.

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
