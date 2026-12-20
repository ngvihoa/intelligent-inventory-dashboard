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

export async function reserveOtpSend(
	emailHash: string,
	limit: { max: number; windowSeconds: number },
) {
	const expired = sql`otp_sends.started_at <= now() - make_interval(secs => ${limit.windowSeconds})`;
	const result = await sql`
 insert into otp_sends (email_hash) values (${emailHash})
 on conflict (email_hash) do update set
 sends = case when ${expired} then 1 else otp_sends.sends + 1 end,
 started_at = case when ${expired} then now() else otp_sends.started_at end
 where otp_sends.sends < ${limit.max} or ${expired}
 returning sends`.execute(db);
	return result.rows.length === 1;
}
export { sql };
export { jsonObjectFrom } from "kysely/helpers/postgres";
