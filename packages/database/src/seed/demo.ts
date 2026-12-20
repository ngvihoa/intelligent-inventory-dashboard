import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import { storageFromEnv } from "../media/r2";
import { localStorage, type Storage } from "../media/storage";
import { cleanPhotos, detachPhotos, syncPhotos } from "../media/sync";
import { provision } from "./access";
import { generate, makes, models, variants } from "./generate";
import { writeSeed } from "./writer";

export async function seedDemo(
	database: "inventory_demo" | "inventory_demo_test",
	options: Parameters<typeof generate>[0],
	reset = false,
	storage: Storage = database === "inventory_demo_test"
		? localStorage(join(tmpdir(), "keyloop-demo-test"))
		: storageFromEnv(),
) {
	const rows = generate(options);
	let stale = new Set<string>();
	await writeSeed(database, async (trx) => {
		const target = await sql<{
			name: string;
		}>`select current_database() as name`.execute(trx);
		if (
			!["inventory_demo", "inventory_demo_test"].includes(database) ||
			target.rows[0].name !== database
		)
			throw Error("Unexpected demo target");
		await sql`select pg_advisory_xact_lock(391028)`.execute(trx);
		stale = await detachPhotos(trx, rows, reset);
		if (reset)
			await trx
				.deleteFrom("vehicles")
				.where("demo_seeded", "=", true)
				.execute();
		await provision(trx);
		await trx
			.insertInto("makes")
			.values(
				makes.map((m) => ({
					...m,
					logo_object_key: `makes/${m.name.toLowerCase()}.webp`,
				})),
			)
			.onConflict((o) =>
				o
					.column("id")
					.doUpdateSet((eb) => ({
						logo_object_key: eb.ref("excluded.logo_object_key"),
					}))
					.where("makes.logo_object_key", "is", null),
			)
			.execute();
		await trx
			.insertInto("models")
			.values(models)
			.onConflict((o) => o.column("id").doNothing())
			.execute();
		await trx
			.insertInto("trims")
			.values(variants.map((v) => v.trim))
			.onConflict((o) => o.column("id").doNothing())
			.execute();
		// Keep batches comfortably below PostgreSQL's parameter limit.
		for (let offset = 0; offset < rows.length; offset += 500) {
			const batch = rows
				.slice(offset, offset + 500)
				.map(({ vehicle }) => ({ ...vehicle, demo_seeded: true }));
			const result = await trx
				.insertInto("vehicles")
				.values(batch)
				.onConflict((o) =>
					o
						.column("id")
						.doUpdateSet((eb) => ({
							dealership_id: eb.ref("excluded.dealership_id"),
							trim_id: eb.ref("excluded.trim_id"),
							stock_number: eb.ref("excluded.stock_number"),
							vin: eb.ref("excluded.vin"),
							registration: eb.ref("excluded.registration"),
							stocked_on: eb.ref("excluded.stocked_on"),
							status: eb.ref("excluded.status"),
							sold_at: eb.ref("excluded.sold_at"),
							condition: eb.ref("excluded.condition"),
							manufacture_year: eb.ref("excluded.manufacture_year"),
							mileage_km: eb.ref("excluded.mileage_km"),
							exterior_color: eb.ref("excluded.exterior_color"),
							interior_color: eb.ref("excluded.interior_color"),
							original_asking_price: eb.ref("excluded.original_asking_price"),
							asking_price: eb.ref("excluded.asking_price"),
							acquisition_cost: eb.ref("excluded.acquisition_cost"),
						}))
						.where("vehicles.demo_seeded", "=", true),
				)
				.executeTakeFirstOrThrow();
			if (result.numInsertedOrUpdatedRows !== BigInt(batch.length))
				throw Error("Demo ID collides with unrelated inventory");
		}
		await syncPhotos(trx, rows, storage, stale);
	});
	if (stale.size)
		await writeSeed(database, async (trx) => {
			await sql`select pg_advisory_xact_lock(391028)`.execute(trx);
			await cleanPhotos(trx, storage, stale);
		});
	return rows.length;
}
