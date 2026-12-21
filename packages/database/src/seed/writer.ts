import type { Transaction } from "kysely";
import { db } from "../index";
import type { Database } from "../types";

export type SeedWriter = Transaction<Database>;
export const testUrl = "postgres://inventory:inventory@127.0.0.1:55433/";
const localUrl = "postgres://inventory:inventory@127.0.0.1:55432/";
export function writeSeed(
	database: string,
	write: (trx: SeedWriter) => Promise<void>,
) {
	const base = database.endsWith("_test") ? testUrl : localUrl;
	if (process.env.DATABASE_URL !== base + database)
		throw Error("Unexpected seed database");
	return db.transaction().execute(write);
}
