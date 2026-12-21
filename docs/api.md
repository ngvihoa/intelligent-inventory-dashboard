# HTTP reference

## Session

`GET /api/auth` returns a Manager (id and name) or null under `manager`. Same-origin JSON POST accepts `{action: "send", email}`, `{action: "verify", email, code}` or `{action: "logout"}`. Success returns `{ok:true}`; send does not disclose registration or delivery. Errors use `{error}`: 400 invalid_input, 401 invalid_code, 403 forbidden, 429 rate_limited, 503 unavailable.

## Health endpoints

- `GET /api/health` reports application liveness.
- `GET /api/ready` returns HTTP 503 if PostgreSQL is unavailable or authentication configuration is invalid. It does not probe SMTP delivery.

## Inventory API

Read the generated contract at [GET /api/v1/openapi.json](http://localhost:3000/api/v1/openapi.json). After OTP sign-in, send the session cookie with each request.

- `/api/v1/dealerships` lists current Dealership Memberships.
- `/api/v1/inventory?dealershipId=<uuid>&page=1&pageSize=25` returns Vehicles oldest first, signal reasons, photo IDs and the latest Proposed Action (newest timestamp, then greatest ID) or null. The response includes unfiltered Dealership totals (including sold Vehicles in the total) and Make/Model choices. Use `search` for literal case-insensitive stock number, Make, Model or Trim text (1-100 characters). Combine `status`, `makeId`, `modelId`, `agingOnly` and `missingPhotosOnly` once each. Flags accept literal `true` or `false`.

- `GET /api/v1/proposed-actions?dealershipId=<uuid>&vehicleId=<uuid>` returns 200 with an array (empty for no decisions), newest first by PostgreSQL timestamp then UUID descending. Each entry has `id`, `managerId`, current `managerName`, `status`, nullable `note` and UTC `createdAt`. The first entry matches inventory’s latest proposal.
- `POST /api/v1/proposed-actions` requires the configured application Origin, JSON content type and no query string. Example body follows.

```json
{
  "dealershipId": "00000000-0000-4000-8000-000000000011",
  "vehicleId": "00000000-0000-4000-8000-000000000062",
  "status": "proposed",
  "note": "Review photos"
}
```

Supply actual IDs from inventory. Each decision may use `proposed`, `in_progress`, `completed` or `dismissed` independently. Omit the note for null, or provide nonblank text of at most 1000 UTF-16 code units before trimming (valid Unicode without NUL). Extra fields are rejected. Each successful POST returns 200 with a new entry, even for identical replays. Check history before retrying an uncertain write. The session supplies the actor and PostgreSQL supplies the timestamp and ID. Membership and Vehicle scope are locked in the transaction. Migration 009 blocks UPDATE, DELETE and TRUNCATE on history. No Vehicle fields change.

Errors use `{error}` with 400 invalid_input, 401 unauthorized, 403 forbidden for both unknown and unassigned Dealerships or an invalid write Origin, 404 not_found for unknown routes or Vehicles outside the authorized scope and 500 internal_error. Empty pages return 200. Replays append a new decision without a 409 conflict.
