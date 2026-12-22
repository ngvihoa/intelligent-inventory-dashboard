# HTTP reference

## Session

`GET /api/auth` returns the signed-in Manager or null under `manager`. For sign-in, send same-origin JSON to `POST /api/auth` with action `send` and an email, then `verify` with the email and code. Use `logout` to end the session. A successful POST returns `{"ok":true}`. The send response does not disclose account existence or delivery.

## Health endpoints

- `GET /api/health` reports application liveness.
- `GET /api/ready` returns HTTP 503 if PostgreSQL is unavailable or authentication configuration is invalid. It does not probe SMTP delivery.

## Inventory API

Open [Swagger UI · /api/v1/docs](http://localhost:3000/api/v1/docs) or [OpenAPI · /api/v1/openapi.json](http://localhost:3000/api/v1/openapi.json). Sign in first and use the same browser session for protected requests.

- `GET /api/v1/dealerships` lists current Dealership Memberships.
- `GET /api/v1/inventory?dealershipId=<uuid>&page=1&pageSize=25` returns Vehicles oldest first, signal reasons, photo IDs and the latest Proposed Action (newest timestamp, then greatest ID) or null. The response includes unfiltered Dealership totals (including sold Vehicles in the total) and Make/Model choices. Use `search` for literal case-insensitive stock number, Make, Model or Trim text (1-100 characters). Use page sizes 1–100 (default 25). Valid statuses are `in_stock`, `reserved` and `sold`. Combine `status`, `makeId`, `modelId`, `agingOnly` and `missingPhotosOnly` once each. Flags accept literal `true` or `false`.

- `GET /api/v1/vehicle-photo` requires `dealershipId`, `vehicleId`, `photoId` and `variant` (thumbnail or full). Authorized reads return WebP bytes or a 302 redirect to a temporary storage URL. Invalid parameters return 400, missing sessions 401, out-of-scope photos 403 and missing local files 404.

## Try the standard seed

Sign in as Linh and [open the District 7 aging list](http://localhost:3000/api/v1/inventory?dealershipId=00000000-0000-4000-8000-000000000011&agingOnly=true). Q7-1001 entered stock on 1 September 2026 and qualifies from 1 December 2026. The same request as Minh should return 403.

## Proposed Actions

- `GET /api/v1/proposed-actions?dealershipId=<uuid>&vehicleId=<uuid>` returns 200 with an array (empty for no decisions), newest first by PostgreSQL timestamp then UUID descending. Each entry has `id`, `managerId`, current `managerName`, `status`, nullable `note` and UTC `createdAt`. The first entry matches inventory’s latest proposal.
- `POST /api/v1/proposed-actions` requires the configured application Origin, JSON content type and no query string. Use IDs returned by inventory.

```json
{
  "dealershipId": "00000000-0000-4000-8000-000000000011",
  "vehicleId": "00000000-0000-4000-8000-000000000061",
  "status": "proposed",
  "note": "Review pricing for aging stock"
}
```

Each decision may use `proposed`, `in_progress`, `completed` or `dismissed` independently. Omit the note for null, or provide nonblank text of at most 1000 UTF-16 code units before trimming (valid Unicode without NUL). Extra fields are rejected. Each successful POST returns 200 with a new entry. Read history before retrying a timed-out POST.

The session supplies the actor and PostgreSQL supplies the timestamp and ID. No Vehicle fields change.

## API errors

Authentication errors include 400 invalid_input, 401 invalid_code, 403 forbidden, 429 rate_limited and 503 unavailable.

Inventory errors use `{error}` with 400 invalid_input, 401 unauthorized, 403 forbidden for both unknown and unassigned Dealerships or an invalid write Origin, 404 not_found for unknown routes or missing resources and 500 internal_error. For a Vehicle outside the selected Dealership, action requests return 404 and photo requests return 403. Empty pages return 200.
