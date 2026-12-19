import { config } from "dotenv";
import { Kysely, PostgresDialect, sql } from "kysely";
import { Pool } from "pg";
import type { Database } from "./types";

config({ path: new URL("../../../.env", import.meta.url) });

const connectionString = process.env.DATABASE_URL;

export const db = new Kysely<Database>({
	dialect: new PostgresDialect({
		pool: new Pool({ connectionString }),
	}),
});

export async function checkDatabaseConnection(): Promise<void> {
	await sql`select 1`.execute(db);
}
