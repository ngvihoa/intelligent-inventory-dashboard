import { db } from "@inventory/database";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
	DealershipAccessDenied,
	listDealerships,
	requireDealership,
} from "./access.server";

const id = (suffix: number) => `00000000-0000-4000-8000-0000000000${suffix}`;
const manager = { id: id(22) };
const district7 = id(11);
const canTho = id(12);

beforeAll(() => {
	if (
		process.env.DATABASE_URL !==
		"postgres://inventory:inventory@127.0.0.1:55432/inventory_test"
	)
		throw Error("Use local inventory_test only");
});
afterAll(() => db.destroy());

it("lists only assigned dealerships and rejects a substituted dealership ID", async () => {
	expect((await listDealerships(manager)).map((d) => d.id)).toEqual([canTho]);
	expect(await listDealerships({ id: id(21) })).toHaveLength(2);
	await expect(requireDealership(manager, canTho)).resolves.toMatchObject({
		id: canTho,
	});
	await expect(requireDealership(manager, district7)).rejects.toThrow(
		DealershipAccessDenied,
	);
});

it.each([
	[22, 12, "23505"],
	[99, 12, "23503"],
	[22, 99, "23503"],
] as const)("rejects invalid membership %i / %i", async (managerId, dealerId, code) => {
	await expect(
		db.transaction().execute(async (trx) => {
			await trx
				.insertInto("dealership_memberships")
				.values({ manager_id: id(managerId), dealership_id: id(dealerId) })
				.execute();
			throw Error("Unexpected membership accepted");
		}),
	).rejects.toMatchObject({ code });
});
