import { afterAll, beforeAll, expect, it } from "vitest";
import { DealershipAccessDenied } from "../../../../src/inventory/access.server";
import { listInventory } from "../../../../src/inventory/query.server";
import { db } from "../index";
import { id, provision } from "./access";
import { seedDemo } from "./demo";
import { localUrl, writeSeed } from "./writer";

beforeAll(() => {
	if (process.env.DATABASE_URL !== `${localUrl}inventory_demo_test`)
		throw Error("Use inventory_demo_test only");
});
afterAll(() => db.destroy());
it("provisions the same branch permissions twice", async () => {
	for (let i = 0; i < 2; i++) await writeSeed("inventory_demo_test", provision);
	for (const [table, count] of [
		["dealer_groups", 2],
		["dealerships", 8],
		["auth_users", 12],
	] as const) {
		expect(await db.selectFrom(table).select("id").execute()).toHaveLength(
			count,
		);
	}
	const scopes = async (n: number) =>
		(
			await db
				.selectFrom("dealership_memberships")
				.select("dealership_id")
				.where("manager_id", "=", id(n))
				.orderBy("dealership_id")
				.execute()
		).map((r) => r.dealership_id);
	expect(await scopes(21)).toEqual([id(11), id(12)]);
	expect(await scopes(22)).toEqual([id(12)]);
});
it("supports distinct model years and round trips whole VND", async () => {
	const rollback = new Error("rollback");
	await expect(
		writeSeed("inventory_demo_test", async (trx) => {
			await trx
				.insertInto("makes")
				.values({ id: id(901), name: "Fixture" })
				.execute();
			await trx
				.insertInto("models")
				.values({ id: id(902), name: "Fixture", make_id: id(901) })
				.execute();
			await trx
				.insertInto("trims")
				.values(
					[2024, 2025].map((model_year) => ({
						model_id: id(902),
						name: "Base",
						model_year,
					})),
				)
				.execute();
			const row = await trx
				.insertInto("vehicles")
				.values({
					dealership_id: id(11),
					stock_number: "ROUNDTRIP",
					stocked_on: "2025-01-01",
					status: "in_stock",
					asking_price: 4295000000,
				})
				.returning("asking_price")
				.executeTakeFirstOrThrow();
			expect(row.asking_price).toBe("4295000000");
			throw rollback;
		}),
	).rejects.toBe(rollback);
});
it.each([
	{ status: "sold" as const },
	{ status: "reserved" as const, sold_at: new Date(0) },
	{ status: "in_stock" as const, condition: "broken" as "new" },
])("enforces stock checks %o", async (fields) => {
	await expect(
		writeSeed("inventory_demo_test", async (trx) => {
			await trx
				.insertInto("vehicles")
				.values({
					dealership_id: id(11),
					stock_number: "INVALID",
					stocked_on: "2025-01-01",
					...fields,
				})
				.execute();
			throw Error("Constraint missing");
		}),
	).rejects.toMatchObject({ code: "23514" });
});

const target = "inventory_demo_test";
const options = { date: "2026-12-20" };
it("refuses the wrong target before deleting anything", async () => {
	await expect(seedDemo("inventory_demo", options, true)).rejects.toThrow(
		"Unexpected seed database",
	);
});
it("repeats identical stock, scopes pages and protects referenced stock during reset", async () => {
	await seedDemo(target, options, true);
	const snapshot = () =>
		db
			.selectFrom("vehicles")
			.select([
				"id",
				"stock_number",
				"trim_id",
				"vin",
				"asking_price",
				"status",
				"stocked_on",
			])
			.where("demo_seeded", "=", true)
			.orderBy("id")
			.execute();
	const first = await snapshot();
	expect(
		await db.selectFrom("vehicle_photos").select("id").execute(),
	).toHaveLength(675);
	expect(
		await db
			.selectFrom("makes")
			.select("id")
			.where("logo_object_key", "is not", null)
			.execute(),
	).toHaveLength(15);
	expect(first).toHaveLength(500);
	await seedDemo(target, options);
	expect(await snapshot()).toEqual(first);
	const manager = { id: id(22) },
		scope = { dealershipId: id(12), pageSize: 3, agingOnly: true };
	const now = new Date(options.date);
	await expect(
		listInventory(manager, { ...scope, dealershipId: id(11) }, now),
	).rejects.toThrow(DealershipAccessDenied);
	const page = await listInventory(manager, scope, now);
	expect(page.vehicles).toHaveLength(3);
	expect(page.vehicles.every((v) => v.aging)).toBe(true);
	expect(
		(await listInventory(manager, { ...scope, page: 2 }, now)).vehicles[0].id,
	).not.toEqual(page.vehicles[0].id);
	const photo = await db
		.insertInto("vehicle_photos")
		.values({
			vehicle_id: first[0].id,
			object_key: "test-only/dependency",
			sort_order: 0,
		})
		.returning("id")
		.executeTakeFirstOrThrow();
	try {
		await expect(
			seedDemo(target, { ...options, size: 2 }, true),
		).rejects.toMatchObject({ code: "23503" });
		expect(await snapshot()).toEqual(first);
	} finally {
		await db.deleteFrom("vehicle_photos").where("id", "=", photo.id).execute();
	}
	const other = await db
		.insertInto("vehicles")
		.values({
			dealership_id: id(11),
			stock_number: "EXTERNAL",
			stocked_on: options.date,
			status: "in_stock",
		})
		.returning("id")
		.executeTakeFirstOrThrow();
	try {
		await seedDemo(target, { ...options, size: 2 }, true);
		expect(await snapshot()).toHaveLength(2);
		expect(
			await db
				.selectFrom("vehicles")
				.select("id")
				.where("id", "=", other.id)
				.executeTakeFirst(),
		).toEqual(other);
		await seedDemo(target, options, true);
		expect(await snapshot()).toEqual(first);
	} finally {
		await db.deleteFrom("vehicles").where("id", "=", other.id).execute();
	}
}, 90000);
it("rolls back earlier batches if a later ID belongs to external stock", async () => {
	await seedDemo(target, options, true);
	const before = await db
		.selectFrom("vehicles")
		.select("vin")
		.where("id", "=", id(100000))
		.executeTakeFirstOrThrow();
	const external = id(100500);
	await db
		.insertInto("vehicles")
		.values({
			id: external,
			dealership_id: id(11),
			stock_number: "EXTERNAL-501",
			stocked_on: options.date,
			status: "in_stock",
		})
		.execute();
	try {
		await expect(
			seedDemo(target, { ...options, size: 501, seed: 123 }, true),
		).rejects.toThrow("collides");
		expect(
			await db
				.selectFrom("vehicles")
				.select("vin")
				.where("id", "=", id(100000))
				.executeTakeFirstOrThrow(),
		).toEqual(before);
	} finally {
		await db.deleteFrom("vehicles").where("id", "=", external).execute();
	}
}, 15000);
it("rolls back failed photo pairs and recovers on retry", async () => {
	const before = await db
		.selectFrom("vehicle_photos")
		.select("object_key")
		.orderBy("object_key")
		.execute();
	let failed = false;
	await expect(
		seedDemo(target, { ...options, seed: 8, size: 20 }, true, {
			async put(key) {
				if (key.endsWith("-thumb.webp")) {
					failed = true;
					throw Error("interrupted");
				}
			},
			async view() {
				throw Error("unused");
			},
			async remove() {
				throw Error("unused");
			},
		}),
	).rejects.toThrow("interrupted");
	expect(failed).toBe(true);
	expect(
		await db
			.selectFrom("vehicle_photos")
			.select("object_key")
			.orderBy("object_key")
			.execute(),
	).toEqual(before);
	await seedDemo(target, { ...options, seed: 8, size: 20 }, true);
	expect(
		await db.selectFrom("vehicle_photos").select("id").execute(),
	).toHaveLength(27);
	await seedDemo(target, options, true);
}, 60000);
