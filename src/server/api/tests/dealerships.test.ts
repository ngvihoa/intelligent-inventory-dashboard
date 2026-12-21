import { db } from "@inventory/database";
import { expect, it } from "vitest";
import { recoverFixtures } from "../../../testFixtures";
import {
	actions,
	get,
	id,
	inventory,
	linh,
	minh,
	post,
	setupApiSessions,
} from "./helpers";

setupApiSessions();
it("resolves the session and membership for each request", async () => {
	for (const path of ["/dealerships", inventory])
		expect(await get(path, "", 401)).toEqual({ error: "unauthorized" });
	expect(await get("/dealerships", minh)).toMatchObject([{ id: id(12) }]);
	expect(await get("/dealerships")).toHaveLength(2);
	for (const scope of [11, 99])
		expect(
			await get(`/inventory?dealershipId=${id(scope)}&status=sold`, minh, 403),
		).toEqual({ error: "forbidden" });
	expect(await get("/unknown", linh, 404)).toEqual({ error: "not_found" });
});
it("revokes the last membership for an existing session while retaining history", async () => {
	const dealershipId = id(12);
	const path = `/inventory?dealershipId=${dealershipId}`;
	const vehicle = (await get(path, minh)).vehicles[0];
	const action = {
		id: id(89),
		manager_id: id(22),
		dealership_id: dealershipId,
		vehicle_id: vehicle.id,
		status: "proposed" as const,
	};
	const membership = db
		.updateTable("dealership_memberships")
		.where("manager_id", "=", id(22))
		.where("dealership_id", "=", dealershipId);
	await db.insertInto("proposed_actions").values(action).execute();
	try {
		await expect(
			db.transaction().execute(async (trx) => {
				await trx
					.deleteFrom("dealership_memberships")
					.where("manager_id", "=", id(22))
					.where("dealership_id", "=", dealershipId)
					.execute();
				throw Error("Unexpected membership deletion");
			}),
		).rejects.toMatchObject({ code: "23503" });
		await membership.set({ revoked_at: new Date() }).execute();
		const revoked = { dealershipId, vehicleId: vehicle.id };
		await get(actions(revoked), minh, 403);
		await post({ ...revoked, status: "completed" }, minh, 403);
		expect(await get(actions(revoked), linh)).toMatchObject([
			{ id: action.id },
		]);
		expect(await get("/dealerships", minh)).toEqual([]);
		expect(await get(path, minh, 403)).toEqual({ error: "forbidden" });
		expect(await get(path, linh)).toMatchObject({
			vehicles: [
				{ latestProposedAction: { id: action.id, managerId: id(22) } },
			],
		});
		await expect(
			db
				.insertInto("proposed_actions")
				.values({ ...action, id: id(90) })
				.execute(),
		).rejects.toMatchObject({ code: "23503" });
	} finally {
		await membership.set({ revoked_at: null }).execute();
		await recoverFixtures();
	}
});
