import { expect, it } from "vitest";
import { api } from "../handler.server";
import { get, id, inventory, linh, minh, setupApiSessions } from "./helpers";

setupApiSessions();
it("only returns photo bytes within the signed-in Manager's Vehicle scope", async () => {
	const page = await get(inventory);
	const vehicle = page.vehicles.find(
		(v: { photoIds: string[] }) => v.photoIds.length,
	);
	const path = `/vehicle-photo?dealershipId=${id(11)}&vehicleId=${vehicle.id}&photoId=${vehicle.photoIds[0]}&variant=thumbnail`;
	await get(path, "", 401);
	await get(path, minh, 403);
	await get(path.replace(vehicle.id, id(62)), linh, 403);
	await get(`${path}&variant=full`, linh, 400);
	await get(`${path}&key=other`, linh, 400);
	for (const variant of ["thumbnail", "full"]) {
		const response = await api({
			request: new Request(
				`http://localhost:3000/api/v1${path.replace("thumbnail", variant)}`,
				{ headers: { cookie: linh } },
			),
		});
		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(response.headers.get("content-type")).toBe("image/webp");
		expect(
			Buffer.from(await response.arrayBuffer()).toString("ascii", 8, 12),
		).toBe("WEBP");
	}
});
