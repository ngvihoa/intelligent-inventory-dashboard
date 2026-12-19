import { Migrator } from "kysely/migration";
import { db } from "./index";
import * as initial from "./migrations/001_initial";

const migrator = new Migrator({
	db,
	provider: {
		async getMigrations() {
			return { "001_initial": initial };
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
