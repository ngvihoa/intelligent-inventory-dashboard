import { authPool, db } from "@inventory/database";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createManagerService } from "../auth/service.server";
import { api, prefix } from "./http.server";

const id = (suffix: number) => `00000000-0000-4000-8000-0000000000${suffix}`;
const inventory = `/inventory?dealershipId=${id(11)}`;
let linh: string;
let minh: string;
async function login(email: string) {
	let code = "";
	const service = createManagerService(async (_, otp) => {
		code = otp;
	});
	const headers = new Headers({ origin: service.origin });
	await service.send(email, headers);
	const response = await service.verify(email, code, headers);
	expect(response.ok).toBe(true);
	return response.headers.getSetCookie()[0].split(";")[0];
}
beforeAll(async () => {
	if (
		process.env.DATABASE_URL !==
		"postgres://inventory:inventory@127.0.0.1:55432/inventory_test"
	)
		throw Error("Use local inventory_test only");
	await authPool.query("truncate auth_sessions, auth_verifications, otp_sends");
	linh = await login("linh.nguyen@example.test");
	minh = await login("minh.tran@example.test");
});
afterAll(() => db.destroy());
async function get(path: string, cookie = linh, status = 200) {
	const response = await api({
		request: new Request(`http://localhost:3000${prefix}${path}`, {
			headers: { cookie },
		}),
	});
	expect(response.status).toBe(status);
	expect(response.headers.get("cache-control")).toBe("no-store");
	expect(response.headers.get("x-request-id")).toBeTruthy();
	return response.json();
}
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
