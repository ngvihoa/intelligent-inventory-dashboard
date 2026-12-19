import { config } from "dotenv";
import { Kysely, PostgresDialect, sql } from "kysely";
import { Pool } from "pg";
import type { Database } from "./types";

config({ path: new URL("../../../.env", import.meta.url) });

const connectionString = process.env.DATABASE_URL;

export const authPool = new Pool({ connectionString });
export const db = new Kysely<Database>({
	dialect: new PostgresDialect({
		pool: authPool,
	}),
});

export async function checkDatabaseConnection(): Promise<void> {
	await sql`select 1`.execute(db);
}

export async function reserveOtpSend(emailHash: string) {
	const result = await sql`
 insert into otp_sends (email_hash) values (${emailHash})
 on conflict (email_hash) do update set
 sends = case when otp_sends.started_at <= now() - interval '1 minute' then 1 else otp_sends.sends + 1 end,
 started_at = greatest(otp_sends.started_at, case when otp_sends.started_at <= now() - interval '1 minute' then now() else otp_sends.started_at end)
 where otp_sends.sends < 3 or otp_sends.started_at <= now() - interval '1 minute'
 returning sends`.execute(db);
	return result.rows.length === 1;
}
