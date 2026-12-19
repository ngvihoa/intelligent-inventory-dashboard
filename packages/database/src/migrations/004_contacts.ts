import { type Kysely, sql } from "kysely";
import type { Database } from "../types";
export async function up(db: Kysely<Database>) {
	await sql`alter table dealerships add address text, add phone varchar(20), add email varchar(255)`.execute(
		db,
	);
}
export async function down(db: Kysely<Database>) {
	await sql`alter table dealerships drop address, drop phone, drop email`.execute(
		db,
	);
}
