import { db, jsonObjectFrom, sql } from "@inventory/database";
import { z } from "zod";
import { type Manager, requireDealership } from "./access.server";
import { businessDate } from "./signals";

export interface InventoryQuery {
	dealershipId: string;
	status?: "in_stock" | "reserved" | "sold";
	makeId?: string;
	modelId?: string;
	agingOnly?: boolean;
	missingPhotosOnly?: boolean;
	page?: number;
	pageSize?: number;
}

export async function listInventory(
	manager: Manager,
	input: InventoryQuery,
	now = new Date(),
) {
	const { dealershipId, page = 1, pageSize = 25 } = input;
	z.uuid().optional().parse(input.makeId);
	z.uuid().optional().parse(input.modelId);
	const offset = (page - 1) * pageSize;
	if (
		!Number.isSafeInteger(page) ||
		page < 1 ||
		!Number.isSafeInteger(pageSize) ||
		pageSize < 1 ||
		pageSize > 100 ||
		!Number.isSafeInteger(offset)
	)
		throw new RangeError("Invalid inventory pagination");
	const dealership = await requireDealership(manager, dealershipId);
	const date = businessDate(now, dealership.timezone);

	// Recheck membership in the data query even if access changed after selection.
	let query = db
		.selectFrom("vehicles as vehicle")
		.innerJoin(
			"dealership_memberships as membership",
			"membership.dealership_id",
			"vehicle.dealership_id",
		)
		.where("membership.manager_id", "=", manager.id)
		.where("membership.revoked_at", "is", null)
		.where("vehicle.dealership_id", "=", dealership.id)
		.leftJoin("trims as trim", "trim.id", "vehicle.trim_id")
		.leftJoin("models as model", "model.id", "trim.model_id")
		.leftJoin("makes as make", "make.id", "model.make_id")
		.select((eb) =>
			jsonObjectFrom(
				eb
					.selectFrom("proposed_actions as action")
					.innerJoin("auth_users as actor", "actor.id", "action.manager_id")
					.whereRef("action.vehicle_id", "=", "vehicle.id")
					.whereRef("action.dealership_id", "=", "vehicle.dealership_id")
					.select([
						"action.id",
						"action.status",
						"action.note",
						"action.manager_id as managerId",
						"actor.name as managerName",
						sql<string>`to_char(action.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`.as(
							"createdAt",
						),
					])
					.orderBy("action.created_at", "desc")
					.orderBy("action.id", "desc")
					.limit(1),
			).as("latestProposedAction"),
		)
		.select([
			"vehicle.id",
			"vehicle.stock_number as stockNumber",
			"vehicle.status",
			"vehicle.sold_at as soldAt",
			"make.name as make",
			"model.name as model",
			"trim.name as trim",
			sql<string>`to_char(vehicle.stocked_on, 'YYYY-MM-DD')`.as("stockedOn"),
		])
		.select(
			sql<
				string[]
			>`array(select p.id from vehicle_photos p where p.vehicle_id = vehicle.id order by p.sort_order, p.id)`.as(
				"photoIds",
			),
		);
	if (input.status !== undefined)
		query = query.where("vehicle.status", "=", input.status);
	if (input.makeId !== undefined)
		query = query.where("make.id", "=", input.makeId);
	if (input.modelId !== undefined)
		query = query.where("model.id", "=", input.modelId);
	if (input.agingOnly || input.missingPhotosOnly)
		query = query.where("vehicle.status", "!=", "sold");
	if (input.agingOnly)
		query = query.where("vehicle.stocked_on", "<", date.agingBefore);
	let filtered = db.selectFrom(query.as("inventory")).selectAll();
	if (input.missingPhotosOnly)
		filtered = filtered.where(sql<boolean>`cardinality("photoIds") = 0`);
	const rows = await filtered
		.orderBy("stockedOn")
		.orderBy("id")
		.offset(offset)
		.limit(pageSize + 1)
		.execute();
	return {
		page,
		pageSize,
		hasNextPage: rows.length > pageSize,
		vehicles: rows.slice(0, pageSize).map((vehicle) => ({
			...vehicle,
			...date.signals(
				vehicle.stockedOn,
				vehicle.photoIds.length > 0,
				vehicle.soldAt,
				vehicle.status === "sold",
			),
		})),
	};
}
