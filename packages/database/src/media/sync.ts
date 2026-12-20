import type { generate } from "../seed/generate";
import type { SeedWriter } from "../seed/writer";
import { photoPlan, publish } from "./prepare";
import { type Storage, thumbnail } from "./storage";

type Rows = ReturnType<typeof generate>;
function photoId(vehicle: string, order: number) {
	return vehicle.replace(/^00000000-/, order === 0 ? "a0010000-" : "a0020000-");
}
export async function detachPhotos(
	trx: SeedWriter,
	rows: Rows,
	reset: boolean,
) {
	let query = trx
		.selectFrom("vehicle_photos as p")
		.innerJoin("vehicles as v", "v.id", "p.vehicle_id")
		.where("v.demo_seeded", "=", true)
		.select(["p.id", "p.vehicle_id", "p.sort_order", "p.object_key"]);
	if (!reset)
		query = query.where(
			"v.id",
			"in",
			rows.map((r) => r.vehicle.id),
		);
	const owned = (await query.execute()).filter(
		(p) =>
			(p.sort_order === 0 || p.sort_order === 1) &&
			p.id === photoId(p.vehicle_id, p.sort_order) &&
			p.object_key === `vehicles/${p.vehicle_id}-${p.sort_order + 1}.webp`,
	);
	if (owned.length)
		await trx
			.deleteFrom("vehicle_photos")
			.where(
				"id",
				"in",
				owned.map((p) => p.id),
			)
			.execute();
	return new Set(owned.map((p) => p.object_key));
}
export async function syncPhotos(
	trx: SeedWriter,
	rows: Rows,
	storage: Storage,
	stale: Set<string>,
) {
	// Detached rows were seed-owned. Any remaining reference to a planned key is unrelated.
	const keys = photoPlan(rows).flatMap((p) => [
		p.object_key,
		thumbnail(p.object_key),
	]);
	if (
		keys.length &&
		(await trx
			.selectFrom("vehicle_photos")
			.select("id")
			.where("object_key", "in", keys)
			.executeTakeFirst())
	)
		throw Error("Demo photo key belongs to another record");
	const photos = await publish(storage, rows);
	for (const p of photos) stale.delete(p.object_key);
	for (let i = 0; i < photos.length; i += 500) {
		await trx
			.insertInto("vehicle_photos")
			.values(
				photos
					.slice(i, i + 500)
					.map((p) => ({ ...p, id: photoId(p.vehicle_id, p.sort_order) })),
			)
			.execute();
	}
}
export async function cleanPhotos(
	trx: SeedWriter,
	storage: Storage,
	keys: Set<string>,
) {
	const used = await trx
		.selectFrom("vehicle_photos")
		.select("object_key")
		.where(
			"object_key",
			"in",
			[...keys].flatMap((key) => [key, thumbnail(key)]),
		)
		.execute();
	for (const row of used)
		keys.delete(row.object_key.replace("-thumb.webp", ".webp"));
	for (const key of keys) {
		await storage.remove(thumbnail(key));
		await storage.remove(key);
	}
}
