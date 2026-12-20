# Demo photos and Make logos v1

Extends [the inventory spec](../spec.md) and replaces the photo distribution and R2 deferral in [the seed spec](demo-inventory-seed.md). Deliver on PR #14.

## User outcomes

- A reviewer can clone and seed locally without Cloudflare credentials, external image searches or access to a private bucket. Include a reproducible, redistributable source collection with attribution and license records. Document how to run both modes.
- A Manager sees a thumbnail for a Vehicle in an assigned Dealership and can request its larger image on demand. Missing photos continue to produce the existing signal for active stock. Use the existing inventory service boundary pending the API and dashboard tickets.
- A maintainer can populate the same private R2 bucket from the same inputs without publishing credentials, sharing a public bucket or uploading unchanged files again.

## Source selection and processing

Cover all 15 Makes with permitted logos. Reuse a curated pool across the 58 Models. Prefer matching Model and color, then Model, then similar body style from the same Make, then a suitable generic image. Mark illustrative imagery in the manifest. Do not claim an exact match for substitutes. Prefer distinct images within a pair. No exact Trim or model-year coverage requirement.

At 500 Vehicles assign 75 with zero photos, 175 with one and 250 with two. Scale for other sizes, preserve deterministic inputs, favor missing photos on recent arrivals and retain active aging examples without images. Preserve other stock distributions and the three test fixtures.

Use Sharp to produce WebP images within 1600 x 1200, thumbnails within 480 x 320 and logos within 256 x 256. Preserve aspect ratio, strip private metadata and avoid upscaling.

## Storage and access

Default to local storage outside the public web root. Use a replaceable private R2 adapter targeting keyloop-inventory. Keep credentials server-side and scope them to the bucket. Never fall back silently from an explicitly selected R2 target. Use the same keys in both modes.

- makes/{make-slug}.webp
- vehicles/{vehicle-id}-{slot}.webp
- vehicles/{vehicle-id}-{slot}-thumb.webp

Slots start at 1. Keep unique original keys per Vehicle Photo, derive thumbnail keys and reuse makes.logo_object_key. No media library table. Authorize the signed-in Manager against the requested Vehicle and its Dealership Membership before serving local bytes or issuing a short-lived R2 signed URL. Resolve keys from trusted metadata. Never accept arbitrary filesystem paths or object keys from the browser.

## Acceptance

- A clean default demo run yields 675 Vehicle Photo rows, 675 original objects, 675 thumbnails and 15 logos. Verify decoding, dimensions, ordering, counts, deterministic reruns and signal behavior including sold stock. Run existing auth and inventory regression tests.
- Verify both image variants before recording a photo. Check content hashes to skip unchanged objects. Exercise a failed upload and retry, interrupted runs, changed seeds and smaller resets. Preserve unrelated records and objects. Limit reset to seed-owned data and keep existing dependency protections.
- Verify unauthenticated and cross-dealership denial, local path safety and signed URL expiry. Test the local flow without cloud credentials. Record live R2 write/read evidence separately from local checks. Keep tokens and signed URLs out of logs.
- Exclude dashboard upload, asset search, public delivery, generalized media management and new dashboard screens.
