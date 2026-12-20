import { type Kysely, sql } from "kysely";
import type { Database } from "../types";

export async function up(db: Kysely<Database>) {
	await sql`
 alter table dealership_memberships add column revoked_at timestamptz;
 create function require_active_membership() returns trigger language plpgsql as $$
 begin
   -- Serialize proposal creation with concurrent revocation.
   perform 1 from dealership_memberships
   where manager_id = new.manager_id and dealership_id = new.dealership_id
     and revoked_at is null for share;
   if not found then
     raise exception 'Active Dealership Membership required' using errcode = '23503';
   end if;
   return new;
 end;
 $$;
 create trigger check_proposal_membership before insert or update on proposed_actions
 for each row execute function require_active_membership();
 `.execute(db);
}
export async function down(db: Kysely<Database>) {
	await sql`
 lock table dealership_memberships in access exclusive mode;
 do $$ begin
   if exists (select from dealership_memberships where revoked_at is not null) then
     raise exception 'Rollback would restore revoked access';
   end if;
 end $$;
 drop trigger check_proposal_membership on proposed_actions;
 drop function require_active_membership();
 alter table dealership_memberships drop column revoked_at;
 `.execute(db);
}
