import { db, sql } from "@inventory/database";
import { afterAll, beforeAll, expect, it } from "vitest";
import { down as rollbackRevocation } from "../../packages/database/src/migrations/008_revoke_membership";
import { writeFixtures } from "../../packages/database/src/seed/fixtures";
import { recoverFixtures } from "../testFixtures";
import {
	DealershipAccessDenied,
	listDealerships,
	requireDealership,
} from "./access.server";

const id = (suffix: number) => `00000000-0000-4000-8000-0000000000${suffix}`;
const manager = { id: id(22) };
const district7 = id(11);
const canTho = id(12);

beforeAll(() => recoverFixtures());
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

import { listInventory } from "./query.server";

const both = { id: id(21) };
const now = new Date("2026-12-30T17:00:00Z");
it("denies a forged scope even when filters match no rows", async () => {
	await expect(
		listInventory(
			manager,
			{ dealershipId: district7, status: "sold" as const },
			now,
		),
	).rejects.toThrow(DealershipAccessDenied);
	const result = await listInventory(manager, { dealershipId: canTho }, now);
	expect(result.vehicles.map((v) => v.stockNumber)).toEqual(["CT-2001"]);
});
it("pages oldest first without multiplying vehicles with two photos", async () => {
	const input = { dealershipId: district7, pageSize: 1 };
	const first = await listInventory(both, input, now);
	expect(first).toMatchObject({
		hasNextPage: true,
		vehicles: [{ stockNumber: "Q7-1001", missingPhotos: null }],
	});
	const second = await listInventory(both, { ...input, page: 2 }, now);
	expect(second).toMatchObject({
		hasNextPage: false,
		vehicles: [
			{
				stockNumber: "Q7-1002",
				missingPhotos: { reason: "No listing photos" },
			},
		],
	});
});
it("combines catalog, status and photo filters before limiting", async () => {
	const input = {
		dealershipId: district7,
		pageSize: 1,
		makeId: id(31),
		modelId: id(42),
		status: "in_stock" as const,
		missingPhotosOnly: true,
	};
	expect((await listInventory(both, input, now)).vehicles).toMatchObject([
		{ model: "Corolla" },
	]);
	for (const filter of [
		{ status: "sold" as const },
		{ makeId: id(32) },
		{ modelId: id(41) },
		{ agingOnly: true },
	]) {
		expect(
			(await listInventory(both, { ...input, ...filter }, now)).vehicles,
		).toEqual([]);
	}
});
it("uses the same local cutoff for SQL filtering and signal reasons", async () => {
	const input = { dealershipId: district7, agingOnly: true };
	const at = (time: string) => listInventory(both, input, new Date(time));
	expect((await at("2026-11-30T16:59:59Z")).vehicles).toEqual([]);
	expect((await at("2026-11-30T17:00:00Z")).vehicles).toMatchObject([
		{ aging: { reason: "In stock 91 days" } },
	]);
});
it.each([
	{ page: 0 },
	{ pageSize: 101 },
	{ page: 1.5 },
])("rejects invalid pagination %o", async (pagination) => {
	await expect(
		listInventory(both, { dealershipId: district7, ...pagination }, now),
	).rejects.toThrow(RangeError);
});
it("filters sold vehicles before paging while keeping reserved stock active", async () => {
	const ids = [id(81), id(82)];
	await db
		.insertInto("vehicles")
		.values(
			ids.map((key, i) => ({
				id: key,
				dealership_id: canTho,
				stock_number: key,
				stocked_on: i ? "2025-02-01" : "2025-01-01",
				status: i ? ("reserved" as const) : ("sold" as const),
				sold_at: i ? null : new Date("2025-04-01T17:00Z"),
			})),
		)
		.execute();
	try {
		const scope = { dealershipId: canTho, pageSize: 1 };
		const sold = await listInventory(
			manager,
			{ ...scope, status: "sold" },
			now,
		);
		expect(sold.summary).toEqual({ total: 3, aging: 2, missingPhotos: 1 });
		expect(sold.catalog).toMatchObject([{ make: "Honda", model: "Civic" }]);
		expect(sold.vehicles).toMatchObject([
			{ daysInStock: 91, aging: null, missingPhotos: null },
		]);
		for (const filter of [{ agingOnly: true }, { missingPhotosOnly: true }]) {
			const page = await listInventory(manager, { ...scope, ...filter }, now);
			expect(page.vehicles[0]).toMatchObject({
				status: "reserved",
				missingPhotos: { reason: "No listing photos" },
			});
		}
	} finally {
		await db.deleteFrom("vehicles").where("id", "in", ids).execute();
	}
});
it.each([
	{ dealershipId: "bad" },
	{ makeId: "bad" },
	{ modelId: "bad" },
])("rejects malformed UUIDs before SQL %o", async (invalid) => {
	await expect(
		listInventory(manager, { dealershipId: canTho, ...invalid }, now),
	).rejects.toMatchObject({ name: "ZodError" });
});

it("selects one attributed proposal per vehicle, breaking timestamp ties by ID", async () => {
	const input = { dealershipId: district7 };
	const vehicle = (await listInventory(both, input, now)).vehicles[0];
	const action = {
		vehicle_id: vehicle.id,
		dealership_id: district7,
		manager_id: both.id,
		status: "proposed" as const,
		created_at: now,
	};
	for (const invalid of [{ manager_id: manager.id }, { dealership_id: canTho }])
		await expect(
			db
				.insertInto("proposed_actions")
				.values({ ...action, ...invalid })
				.execute(),
		).rejects.toMatchObject({ code: "23503" });
	const ids = [id(91), id(92), id(93)];
	await db
		.insertInto("proposed_actions")
		.values([
			{ ...action, id: ids[0] },
			{ ...action, id: ids[1], note: "Review photos" },
			{ ...action, id: ids[2], created_at: new Date(0) },
		])
		.execute();
	try {
		await expect(
			db.transaction().execute(async (trx) => {
				await sql`truncate proposed_actions`.execute(trx);
				throw Error("Unexpected history truncation");
			}),
		).rejects.toMatchObject({ code: "23514" });
		for (const change of [
			db
				.updateTable("proposed_actions")
				.set({ note: "overwrite" })
				.where("id", "=", ids[0]),
			db.deleteFrom("proposed_actions").where("id", "=", ids[0]),
		]) {
			await expect(change.execute()).rejects.toMatchObject({ code: "23514" });
		}
		expect((await listInventory(both, input, now)).vehicles).toMatchObject([
			{
				latestProposedAction: {
					id: ids[1],
					managerId: both.id,
					managerName: expect.any(String),
					status: "proposed",
					note: "Review photos",
					createdAt: now.toISOString(),
				},
			},
			{ latestProposedAction: null },
		]);
	} finally {
		await recoverFixtures();
	}
});

it("keeps revoked access disabled across seed reruns and refuses unsafe rollback", async () => {
	await expect(
		db.transaction().execute(async (trx) => {
			await trx
				.updateTable("dealership_memberships")
				.set({ revoked_at: now })
				.where("manager_id", "=", manager.id)
				.where("dealership_id", "=", canTho)
				.execute();
			await writeFixtures(trx);
			const row = await trx
				.selectFrom("dealership_memberships")
				.select("revoked_at")
				.where("manager_id", "=", manager.id)
				.where("dealership_id", "=", canTho)
				.executeTakeFirstOrThrow();
			expect(row.revoked_at).toEqual(now);
			await rollbackRevocation(trx);
			throw Error("Unexpected rollback");
		}),
	).rejects.toThrow("Rollback would restore revoked access");
});

it("normalizes search and rejects invalid terms before database reads", async () => {
	const scope = { dealershipId: canTho };
	expect(
		(await listInventory(manager, { ...scope, search: "  civic  " }, now))
			.vehicles,
	).toHaveLength(1);
	for (const search of [" ", "x".repeat(101), "\0"])
		await expect(
			listInventory(manager, { ...scope, search }, now),
		).rejects.toMatchObject({ name: "ZodError" });
});

it("recovers interrupted browser and membership checks without changing the seed policy", async () => {
	await db
		.insertInto("vehicles")
		.values({
			id: id(88),
			dealership_id: canTho,
			stock_number: "API-88",
			stocked_on: "2000-01-01",
			status: "reserved",
		})
		.execute();
	await db
		.insertInto("proposed_actions")
		.values({
			id: id(89),
			vehicle_id: id(88),
			dealership_id: canTho,
			manager_id: manager.id,
			status: "proposed",
		})
		.execute();
	await db
		.updateTable("dealership_memberships")
		.set({ revoked_at: now })
		.where("manager_id", "=", manager.id)
		.where("dealership_id", "=", canTho)
		.execute();
	await recoverFixtures();
	expect(
		(await listInventory(manager, { dealershipId: canTho }, now)).summary.total,
	).toBe(1);
});
