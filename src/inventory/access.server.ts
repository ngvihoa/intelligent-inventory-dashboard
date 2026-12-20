import { db } from "@inventory/database";
import { z } from "zod";

export type Manager = { id: string };
export class DealershipAccessDenied extends Error {}

function memberships(manager: Manager) {
	return db
		.selectFrom("dealership_memberships as membership")
		.innerJoin(
			"dealerships as dealership",
			"dealership.id",
			"membership.dealership_id",
		)
		.where("membership.manager_id", "=", manager.id)
		.where("membership.revoked_at", "is", null)
		.select(["dealership.id", "dealership.name", "dealership.timezone"]);
}
export function listDealerships(manager: Manager) {
	return memberships(manager)
		.orderBy("dealership.name")
		.orderBy("dealership.id")
		.execute();
}
export async function requireDealership(
	manager: Manager,
	dealershipId: string,
) {
	z.uuid().parse(dealershipId);
	const dealership = await memberships(manager)
		.where("dealership.id", "=", dealershipId)
		.executeTakeFirst();
	if (!dealership) throw new DealershipAccessDenied("Dealership access denied");
	return dealership;
}
