import { db } from "@inventory/database";
import type { z } from "zod";
import {
	DealershipAccessDenied,
	type Manager,
} from "../inventory/access.server";
import { proposal, scope } from "./proposal";

export class VehicleNotFound extends Error {}
type Scope = z.infer<typeof scope>;
type Proposal = z.infer<typeof proposal>;

function withVehicle<T>(
	manager: Manager,
	{ dealershipId, vehicleId }: Scope,
	run: (trx: typeof db) => Promise<T>,
) {
	return db.transaction().execute(async (trx) => {
		const membership = await trx
			.selectFrom("dealership_memberships")
			.select("manager_id")
			.where("manager_id", "=", manager.id)
			.where("dealership_id", "=", dealershipId)
			.where("revoked_at", "is", null)
			.forShare()
			.executeTakeFirst();
		if (!membership) throw new DealershipAccessDenied();
		const vehicle = await trx
			.selectFrom("vehicles")
			.select("id")
			.where("id", "=", vehicleId)
			.where("dealership_id", "=", dealershipId)
			.forKeyShare()
			.executeTakeFirst();
		if (!vehicle) throw new VehicleNotFound();
		return run(trx);
	});
}
function history(trx: typeof db, input: Scope) {
	return trx
		.selectFrom("proposed_actions as a")
		.innerJoin("auth_users as actor", "actor.id", "a.manager_id")
		.where("a.dealership_id", "=", input.dealershipId)
		.where("a.vehicle_id", "=", input.vehicleId)
		.select([
			"a.id",
			"a.status",
			"a.note",
			"a.manager_id as managerId",
			"actor.name as managerName",
			"a.created_at as createdAt",
		])
		.orderBy("a.created_at", "desc")
		.orderBy("a.id", "desc");
}
export async function listActions(manager: Manager, input: Scope) {
	const target = scope.parse(input);
	return withVehicle(manager, target, async (trx) => {
		const rows = await history(trx, target).execute();
		return rows.map((row) => ({
			...row,
			createdAt: row.createdAt.toISOString(),
		}));
	});
}
export async function appendAction(manager: Manager, input: Proposal) {
	const decision = proposal.parse(input);
	return withVehicle(manager, decision, async (trx) => {
		const { id } = await trx
			.insertInto("proposed_actions")
			.values({
				dealership_id: decision.dealershipId,
				vehicle_id: decision.vehicleId,
				manager_id: manager.id,
				status: decision.status,
				note: decision.note ?? null,
			})
			.returning("id")
			.executeTakeFirstOrThrow();
		const row = await history(trx, decision)
			.where("a.id", "=", id)
			.executeTakeFirstOrThrow();
		return { ...row, createdAt: row.createdAt.toISOString() };
	});
}
