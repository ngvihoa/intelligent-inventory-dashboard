# Use a shared vehicle catalog and external object storage

Keep a canonical Make → Model → Trim catalog in the application's PostgreSQL database, shared across Dealer Groups and Dealerships; Vehicles reference a Trim when known. Store vehicle photos and Make logos as objects outside PostgreSQL, retaining only object keys and useful metadata in relational tables. This keeps catalog identity consistent while avoiding binary image payloads in the transactional database; thumbnails should be served in inventory lists and full-size images loaded on demand.
