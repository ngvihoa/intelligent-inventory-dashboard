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
