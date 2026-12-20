import { db } from "@inventory/database";
import {
	type Storage,
	storageFromEnv,
	thumbnail,
} from "@inventory/database/media";
import { z } from "zod";
import { managerService } from "../auth/service.server";
import { DealershipAccessDenied } from "./access.server";

const request = z.strictObject({
	dealershipId: z.uuid(),
	vehicleId: z.uuid(),
	photoId: z.uuid(),
	variant: z.enum(["thumbnail", "full"]),
});
export class SignInRequired extends Error {}

let defaultStorage: Storage | undefined;
export async function readVehiclePhoto(
	headers: Headers,
	input: z.input<typeof request>,
	storage?: Pick<Storage, "view">,
) {
	const manager = await managerService().getManager(headers);
	if (!manager) throw new SignInRequired();
	const { dealershipId, vehicleId, photoId, variant } = request.parse(input);
	const photo = await db
		.selectFrom("vehicle_photos as p")
		.innerJoin("vehicles as v", "v.id", "p.vehicle_id")
		.innerJoin(
			"dealership_memberships as m",
			"m.dealership_id",
			"v.dealership_id",
		)
		.where("m.manager_id", "=", manager.id)
		.where("m.revoked_at", "is", null)
		.where("v.dealership_id", "=", dealershipId)
		.where("v.id", "=", vehicleId)
		.where("p.id", "=", photoId)
		.select("p.object_key")
		.executeTakeFirst();
	if (!photo) throw new DealershipAccessDenied();
	const key =
		variant === "thumbnail" ? thumbnail(photo.object_key) : photo.object_key;
	if (storage) return storage.view(key);
	defaultStorage ??= storageFromEnv();
	return defaultStorage.view(key);
}
