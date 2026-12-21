import { db } from "@inventory/database";
import { expect, it } from "vitest";
import { recoverFixtures } from "../../../testFixtures";
import { get, id, inventory, linh, minh, setupApiSessions } from "./helpers";

setupApiSessions();
it("paginates and combines stock, catalog and signal filters", async () => {
	expect(
		await get(`${inventory}&pageSize=1&missingPhotosOnly=false`),
	).toMatchObject({
		page: 1,
		pageSize: 1,
		hasNextPage: true,
		vehicles: [{ stockNumber: "Q7-1001", latestProposedAction: null }],
	});
	expect(await get(`${inventory}&pageSize=1&page=2`)).toMatchObject({
		hasNextPage: false,
		vehicles: [{ stockNumber: "Q7-1002" }],
	});
	expect(
		await get(
			inventory +
				`&status=in_stock&makeId=${id(31)}&modelId=${id(42)}&missingPhotosOnly=true&agingOnly=false`,
		),
	).toMatchObject({
		vehicles: [
			{ model: "Corolla", missingPhotos: { reason: "No listing photos" } },
		],
	});
	expect(await get(`${inventory}&status=sold`)).toMatchObject({ vehicles: [] });
});
it.each([
	"search=%00",
	`search=${"+".repeat(100)}x`,
	`search=${"x".repeat(101)}`,
	"page=0",
	"page=1.5",
	"page=-1",
	"page=9007199254740991&pageSize=100",
	"pageSize=101",
	"pageSize=",
	"status=unknown",
	"makeId=x",
	"modelId=x",
	"agingOnly=1",
	"missingPhotosOnly=no",
	"page=1&page=2",
	"managerId=x",
	"status[]=sold",
])("rejects %s", async (query) => {
	expect(await get(`${inventory}&${query}`, linh, 400)).toEqual({
		error: "invalid_input",
	});
});
it.each([
	"/inventory",
	"/inventory?dealershipId=bad",
	"/dealerships?managerId=x",
])("rejects invalid scope %s", async (path) => {
	expect(await get(path, linh, 400)).toEqual({ error: "invalid_input" });
});

it("returns the latest proposal and aging reason only within the authorized inventory", async () => {
	const vehicleId = id(88);
	const dealershipId = id(11);
	await db
		.insertInto("vehicles")
		.values({
			id: vehicleId,
			dealership_id: dealershipId,
			stock_number: "API-88",
			stocked_on: "2000-01-01",
			status: "reserved",
		})
		.execute();
	try {
		await db
			.insertInto("proposed_actions")
			.values({
				vehicle_id: vehicleId,
				manager_id: id(21),
				dealership_id: dealershipId,
				status: "proposed",
				note: "Check price",
			})
			.execute();
		expect(
			await get(`${inventory}&agingOnly=true&status=reserved`),
		).toMatchObject({
			vehicles: [
				{
					id: vehicleId,
					aging: { reason: expect.stringMatching(/^In stock \d+ days$/) },
					latestProposedAction: {
						managerId: id(21),
						note: "Check price",
						status: "proposed",
					},
				},
			],
		});
		expect(await get(inventory, minh, 403)).toEqual({ error: "forbidden" });
	} finally {
		await recoverFixtures();
	}
});

it("searches literal text across stock and catalog while retaining dealership totals", async () => {
	const page = await get(`${inventory}&search=TOYOTA%20cor&pageSize=1`);
	expect(page.vehicles).toMatchObject([{ stockNumber: "Q7-1002" }]);
	expect(page.summary).toMatchObject({ total: 2, missingPhotos: 1 });
	expect(page.catalog).toMatchObject([
		{ model: "Camry" },
		{ model: "Corolla" },
	]);
	for (const search of ["CT-2001", "%25", "_"])
		expect((await get(`${inventory}&search=${search}`)).vehicles).toEqual([]);
	expect((await get(`${inventory}&search=q7-1001`)).vehicles).toHaveLength(1);
});
