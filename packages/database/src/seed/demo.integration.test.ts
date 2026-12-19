import { afterAll, expect, it } from "vitest";
import { db } from "../index";
import { id, provision } from "./access";
import { writeSeed } from "./writer";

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
