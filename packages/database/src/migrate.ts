import { Migrator } from "kysely/migration";
import { db } from "./index";
import * as initial from "./migrations/001_initial";
import * as auth from "./migrations/002_auth";
import * as accounts from "./migrations/003_auth_accounts";
import * as contacts from "./migrations/004_contacts";
import * as stock from "./migrations/005_stock";
import * as ownership from "./migrations/006_ownership";

import * as actions from "./migrations/007_proposed_actions";

import * as revocation from "./migrations/008_revoke_membership";

const migrator = new Migrator({
	db,
	provider: {
		async getMigrations() {
			return {
				"008_revoke_membership": revocation,
				"007_proposed_actions": actions,
				"006_ownership": ownership,
				"005_stock": stock,
				"004_contacts": contacts,
				"001_initial": initial,
				"002_auth": auth,
				"003_auth_accounts": accounts,
			};
		},
	},
});

const { error, results } = await migrator.migrateToLatest();
for (const result of results ?? []) {
	console.info(`${result.status}: ${result.migrationName}`);
}
if (error) {
	console.error("Database migration failed", error);
	process.exitCode = 1;
}
await db.destroy();
