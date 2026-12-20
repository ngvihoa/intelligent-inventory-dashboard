# Revoke Dealership Memberships while retaining proposal attribution

A Proposed Action references the recording Manager and Dealership through a composite foreign key. Deleting that membership would break the reference. Cascading deletion would erase history.

Set `revoked_at` on the membership to revoke access. Only rows with a null timestamp grant access to inventory and photos. A PostgreSQL trigger locks the active membership for share during proposal creation so a concurrent revocation and proposal have a consistent order. Existing proposals remain visible to authorized Managers. The foreign key still prevents deletion of referenced memberships.

Regranting access requires explicitly clearing the timestamp. Seed reruns preserve revocations. Rollback refuses to drop the column while any revocation exists because that would restore access.
