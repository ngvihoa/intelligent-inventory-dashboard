import { db } from "@inventory/database";
import { afterAll, beforeAll, expect } from "vitest";
import { createManagerService } from "../../../auth/service.server";
import { recoverFixtures } from "../../../testFixtures";
import { api, prefix } from "../handler.server";

export const id = (suffix: number) =>
	`00000000-0000-4000-8000-0000000000${suffix}`;
export const inventory = `/inventory?dealershipId=${id(11)}`;
export let linh: string;
export let minh: string;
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
export function setupApiSessions() {
	beforeAll(async () => {
		await recoverFixtures({ resetAuth: true });
		linh = await login("linh.nguyen@example.test");
		minh = await login("minh.tran@example.test");
	});
	afterAll(() => db.destroy());
}
export async function get(path: string, cookie = linh, status = 200) {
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
export const endpoint = "/proposed-actions";
export const target = { dealershipId: id(11), vehicleId: id(88) };
export const decision = {
	...target,
	status: "proposed",
	note: " Check photos ",
};
export function actions(input = target) {
	return [endpoint, new URLSearchParams(input)].join("?");
}
export async function post(
	body: unknown,
	cookie = linh,
	status = 200,
	origin = "http://localhost:3000",
) {
	const response = await api({
		request: new Request(`http://localhost:3000${prefix}${endpoint}`, {
			method: "POST",
			headers: { cookie, origin, "content-type": "application/json" },
			body: JSON.stringify(body),
		}),
	});
	expect(response.status).toBe(status);
	expect(response.headers.get("cache-control")).toBe("no-store");
	expect(response.headers.get("x-request-id")).toBeTruthy();
	return response.json();
}
