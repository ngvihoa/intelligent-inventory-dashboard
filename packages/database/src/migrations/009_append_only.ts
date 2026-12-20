import { type Kysely, sql } from "kysely";
import type { Database } from "../types";
export async function up(db: Kysely<Database>) {
	await sql`
create function reject_action_change() returns trigger language plpgsql as $$
begin
 raise exception 'Proposed Actions are append-only' using errcode = '23514';
end;
$$;
create trigger immutable_actions before update or delete or truncate on proposed_actions for each statement execute function reject_action_change();
`.execute(db);
}
export async function down(db: Kysely<Database>) {
	await sql`drop trigger immutable_actions on proposed_actions; drop function reject_action_change();`.execute(
		db,
	);
}
