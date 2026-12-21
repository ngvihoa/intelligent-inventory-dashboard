import { readFile } from "node:fs/promises";
import { db } from "@inventory/database";
import {
	type Storage,
	storageFromEnv,
	thumbnail,
} from "@inventory/database/media";
import { z } from "zod";
import { managerService } from "../auth/service.server";
import { DealershipAccessDenied } from "./access.server";

export const photoRequest = z.strictObject({
	dealershipId: z.uuid(),
	vehicleId: z.uuid(),
	photoId: z.uuid(),
	variant: z.enum(["thumbnail", "full"]),
});
// The original three fixtures predate the WebP demo seed. Only these
// exact metadata keys map to the bundled model illustrations.
const fixtureFiles = new Map([
	["demo/vehicles/q7-1001/1.jpg", "toyotacamry.webp"],
	["demo/vehicles/q7-1001/2.jpg", "toyotacamryb.webp"],
	["demo/vehicles/ct-2001/1.jpg", "hondacivicx.webp"],
]);
export class SignInRequired extends Error {}

let defaultStorage: Storage | undefined;
export async function readVehiclePhoto(
	headers: Headers,
	input: z.input<typeof photoRequest>,
	storage?: Pick<Storage, "view">,
) {
	const manager = await managerService().getManager(headers);
	if (!manager) throw new SignInRequired();
	const { dealershipId, vehicleId, photoId, variant } =
		photoRequest.parse(input);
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
	const file = fixtureFiles.get(photo.object_key);
	if (file)
		return { bytes: await readFile(`packages/database/assets/${file}`) };
	const key =
		variant === "thumbnail" ? thumbnail(photo.object_key) : photo.object_key;
	if (storage) return storage.view(key);
	defaultStorage ??= storageFromEnv();
	return defaultStorage.view(key);
}
