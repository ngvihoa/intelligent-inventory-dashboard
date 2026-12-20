import { type Kysely, sql } from "kysely";
import type { Database } from "../types";
export async function up(db: Kysely<Database>) {
	await sql`alter table vehicles add demo_seeded boolean not null default false`.execute(
		db,
	);
}
export async function down(db: Kysely<Database>) {
	await sql`alter table vehicles drop demo_seeded`.execute(db);
}
