import { db } from "@inventory/database";
import { expect, it } from "vitest";
import { recoverFixtures } from "../../../testFixtures";
import { errors } from "../../middleware/error-handler.server";
import { api, prefix } from "../handler.server";
import {
	actions,
	decision,
	endpoint,
	get,
	id,
	inventory,
	linh,
	minh,
	post,
	setupApiSessions,
	target,
} from "./helpers";

setupApiSessions();
it("denies reads and writes without a session or active membership and hides foreign Vehicles", async () => {
	for (const [cookie, status, error] of [
		["", 401, "unauthorized"],
		[minh, 403, "forbidden"],
		[linh, 404, "not_found"],
	] as const) {
		const input = {
			...target,
			vehicleId: (
				await get(
					status === 404 ? `/inventory?dealershipId=${id(12)}` : inventory,
				)
			).vehicles[0].id,
		};
		expect(await get(actions(input), cookie, status)).toEqual({ error });
		expect(await post({ ...decision, ...input }, cookie, status)).toEqual({
			error,
		});
	}
	expect(await post(decision, linh, 403, "https://foreign.test")).toEqual({
		error: "forbidden",
	});
});
it("rejects invalid write envelopes and unknown routes", async () => {
	for (const [path, origin, type, body, status] of [
		[endpoint, "", "application/json", JSON.stringify(decision), 403],
		[
			endpoint,
			"http://localhost:3000",
			"text/plain",
			JSON.stringify(decision),
			400,
		],
		[endpoint, "http://localhost:3000", "", JSON.stringify(decision), 400],
		[endpoint, "http://localhost:3000", "application/json", "{", 400],
		[
			`${endpoint}?extra=1`,
			"http://localhost:3000",
			"application/json",
			JSON.stringify(decision),
			400,
		],
		["/unknown", "http://localhost:3000", "application/json", "{}", 404],
	] as const) {
		const headers = new Headers({ cookie: linh });
		if (origin) headers.set("origin", origin);
		if (type) headers.set("content-type", type);
		const response = await api({
			request: new Request(`http://localhost:3000${prefix}${path}`, {
				method: "POST",
				headers,
				body: new TextEncoder().encode(body),
			}),
		});
		expect(response.status).toBe(status);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(response.headers.get("x-request-id")).toBeTruthy();
		expect(await response.json()).toEqual({ error: errors[status] });
	}
	expect(await post({ ...decision, dealershipId: id(99) }, linh, 403)).toEqual({
		error: "forbidden",
	});
});
it("validates scope, note, status and server-owned fields", async () => {
	for (const invalid of [
		{ status: "sold" },
		{ vehicleId: "bad" },
		{ note: " " },
		{ note: "x".repeat(1001) },
		{ note: "\0" },
		{ managerId: id(22) },
		{ createdAt: new Date() },
		{ askingPrice: 0 },
	]) {
		expect(await post({ ...decision, ...invalid }, linh, 400)).toEqual({
			error: "invalid_input",
		});
	}
	expect(await get(`${actions()}&vehicleId=${id(88)}`, linh, 400)).toEqual({
		error: "invalid_input",
	});
});
it("appends every replay, returns attribution and preserves all Vehicle fields", async () => {
	await db
		.insertInto("vehicles")
		.values({
			id: target.vehicleId,
			dealership_id: target.dealershipId,
			stock_number: "API-88",
			stocked_on: "2000-01-01",
			status: "reserved",
			asking_price: "9000",
		})
		.execute();
	try {
		const vehicle = db
			.selectFrom("vehicles")
			.selectAll()
			.where("id", "=", target.vehicleId);
		const before = await vehicle.executeTakeFirstOrThrow();
		expect(await get(actions())).toEqual([]);
		await db
			.insertInto("proposed_actions")
			.values(
				[91, 92].map((n) => ({
					id: id(n),
					manager_id: id(21),
					dealership_id: target.dealershipId,
					vehicle_id: target.vehicleId,
					status: "proposed" as const,
					created_at: new Date(0),
				})),
			)
			.execute();
		const ties = await get(actions());
		expect(ties).toMatchObject([{ id: id(92) }, { id: id(91) }]);
		const first = await post(decision);
		expect(first).toMatchObject({
			managerId: id(21),
			managerName: expect.any(String),
			status: "proposed",
			note: "Check photos",
			createdAt: expect.any(String),
		});
		const replay = await post(decision);
		expect(replay.id).not.toBe(first.id);
		const latest = await post({ ...target, status: "completed" });
		expect(latest.note).toBeNull();
		const expected = [latest, replay, first, ...ties];
		expect(await get(actions())).toEqual(expected);
		expect(
			(await get(`${inventory}&search=API-88`)).vehicles[0]
				.latestProposedAction,
		).toEqual(latest);
		expect(await vehicle.executeTakeFirstOrThrow()).toEqual(before);
	} finally {
		await recoverFixtures();
	}
});
