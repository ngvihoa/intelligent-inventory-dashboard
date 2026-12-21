import { db } from "@inventory/database";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import {
	appendAction as appendDirect,
	listActions as listDirect,
} from "../actions/history.server";
import { createManagerService, managerService } from "../auth/service.server";
import * as signals from "../inventory/signals";
import { recoverFixtures } from "../testFixtures";
import { api, errors, prefix } from "./http.server";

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
	await recoverFixtures({ resetAuth: true });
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
	"search=%00",
	`search=${"+".repeat(100)}x`,
	`search=${"x".repeat(101)}`,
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

it("serves the public contract with cookie security, query constraints and response bodies", async () => {
	const doc = await get("/openapi.json", "");
	expect(doc.servers).toEqual([{ url: prefix }]);
	expect(doc.security).toEqual([{ managerSession: [] }]);
	expect(doc.components.securitySchemes.managerSession).toMatchObject({
		in: "cookie",
		name: "better-auth.session_token",
	});
	const operation = doc.paths["/inventory"].get;
	expect(operation.parameters).toContainEqual(
		expect.objectContaining({
			name: "search",
			schema: expect.objectContaining({ minLength: 1, maxLength: 100 }),
		}),
	);
	const properties =
		operation.responses[200].content["application/json"].schema.properties;
	expect(properties.summary.description).toContain("Unfiltered");
	expect(properties.summary.properties.total.minimum).toBe(0);
	expect(properties.catalog.description).toContain("before filtering");
	expect(properties.summary.required).toEqual(
		expect.arrayContaining(["aging", "total", "missingPhotos"]),
	);
	expect(properties.catalog.items.required).toEqual(
		expect.arrayContaining(["make", "makeId", "model", "modelId"]),
	);
	expect(properties.vehicles.items.required).toEqual(
		expect.arrayContaining(["askingPrice", "year", "mileageKm"]),
	);
	for (const parameter of operation.parameters)
		expect(parameter.allowEmptyValue).toBe(false);
	expect(operation.parameters).toEqual(
		expect.arrayContaining([
			expect.objectContaining({
				name: "dealershipId",
				required: true,
				schema: expect.objectContaining({ format: "uuid" }),
			}),
			expect.objectContaining({
				name: "pageSize",
				schema: expect.objectContaining({ pattern: expect.any(String) }),
			}),
			expect.objectContaining({
				name: "agingOnly",
				schema: expect.objectContaining({ enum: ["true", "false"] }),
			}),
		]),
	);
	for (const path of ["/dealerships", "/inventory"]) {
		const responses = doc.paths[path].get.responses;
		expect(responses[404]).toBeUndefined();
		expect(responses[400].description).toContain("Invalid");

		expect(Object.keys(responses)).toEqual(
			expect.arrayContaining(["200", "400", "401", "500"]),
		);
		expect(
			responses[400].content["application/json"].schema.properties.error.enum,
		).toEqual(["invalid_input"]);
	}
	expect(
		operation.responses[403].content["application/json"].schema.properties.error
			.enum,
	).toEqual(["forbidden"]);
	expect(
		operation.responses[200].content["application/json"].schema.properties
			.vehicles.items.properties.latestProposedAction,
	).toBeDefined();
});

it("returns the latest proposal and aging reason only within the authorized inventory", async () => {
	const vehicleId = id(88);
	const dealershipId = id(11);
	await db
		.insertInto("vehicles")
		.values({
			id: vehicleId,
			dealership_id: dealershipId,
			stock_number: "API-88",
			stocked_on: "2000-01-01",
			status: "reserved",
		})
		.execute();
	try {
		await db
			.insertInto("proposed_actions")
			.values({
				vehicle_id: vehicleId,
				manager_id: id(21),
				dealership_id: dealershipId,
				status: "proposed",
				note: "Check price",
			})
			.execute();
		expect(
			await get(`${inventory}&agingOnly=true&status=reserved`),
		).toMatchObject({
			vehicles: [
				{
					id: vehicleId,
					aging: { reason: expect.stringMatching(/^In stock \d+ days$/) },
					latestProposedAction: {
						managerId: id(21),
						note: "Check price",
						status: "proposed",
					},
				},
			],
		});
		expect(await get(inventory, minh, 403)).toEqual({ error: "forbidden" });
	} finally {
		await recoverFixtures();
	}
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

it("matches routes before validating query keys", async () => {
	expect(await get("/unknown?foo_bar=1&foo_bar=2", linh, 404)).toEqual({
		error: "not_found",
	});
});
it("rejects an invalid session cookie", async () => {
	expect(await get(inventory, `${linh}x`, 401)).toEqual({
		error: "unauthorized",
	});
});
it.each([
	"session",
	"procedure",
])("correlates %s failures without exposing exception details", async (stage) => {
	const log = vi.spyOn(console, "error").mockImplementation(() => {});
	const failure =
		stage === "procedure"
			? vi.spyOn(signals, "businessDate").mockImplementationOnce(() => {
					throw Error("sensitive detail");
				})
			: vi
					.spyOn(managerService(), "getManager")
					.mockRejectedValueOnce(new Error("sensitive detail"));
	try {
		const response = await api({
			request: new Request(`http://localhost:3000${prefix}${inventory}`, {
				headers: { cookie: linh },
			}),
		});
		expect(response.status).toBe(500);
		expect(await response.json()).toEqual({ error: "internal_error" });
		expect(log.mock.calls).toEqual([
			[
				{
					event: "inventory.request_failed",
					method: "GET",
					requestId: response.headers.get("x-request-id"),
				},
			],
		]);
	} finally {
		failure.mockRestore();
		log.mockRestore();
	}
});
it("documents secure cookies for a normalized HTTPS origin", async () => {
	vi.stubEnv("BETTER_AUTH_URL", "HTTPS://example.test");
	try {
		expect(
			(await get("/openapi.json", "")).components.securitySchemes.managerSession
				.name,
		).toBe("__Secure-better-auth.session_token");
	} finally {
		vi.unstubAllEnvs();
	}
});

it("searches literal text across stock and catalog while retaining dealership totals", async () => {
	const page = await get(`${inventory}&search=TOYOTA%20cor&pageSize=1`);
	expect(page.vehicles).toMatchObject([{ stockNumber: "Q7-1002" }]);
	expect(page.summary).toMatchObject({ total: 2, missingPhotos: 1 });
	expect(page.catalog).toMatchObject([
		{ model: "Camry" },
		{ model: "Corolla" },
	]);
	for (const search of ["CT-2001", "%25", "_"])
		expect((await get(`${inventory}&search=${search}`)).vehicles).toEqual([]);
	expect((await get(`${inventory}&search=q7-1001`)).vehicles).toHaveLength(1);
});

const endpoint = "/proposed-actions";
const target = { dealershipId: id(11), vehicleId: id(88) };
const decision = { ...target, status: "proposed", note: " Check photos " };
function actions(input = target) {
	return [endpoint, new URLSearchParams(input)].join("?");
}
async function post(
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
it("rejects invalid direct service calls through the returned promise", async () => {
	const manager = { id: id(21) };
	await expect(
		listDirect(manager, { ...target, vehicleId: "bad" }),
	).rejects.toMatchObject({ name: "ZodError" });
	await expect(
		appendDirect(manager, { ...target, status: "completed", note: " " }),
	).rejects.toMatchObject({ name: "ZodError" });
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
	const contract = (await get("/openapi.json", "")).paths[endpoint];
	expect(contract.get.responses[403].description).not.toMatch(/origin/i);
	expect(contract.post.responses[403].description).toMatch(/origin/i);
	for (const operation of [contract.get, contract.post])
		expect(Object.keys(operation.responses)).toEqual([
			"200",
			"400",
			"401",
			"403",
			"404",
			"500",
		]);
	expect(
		contract.post.requestBody.content["application/json"].schema.required,
	).toContain("status");
});
it("appends every replay, retains attribution after reconnect and preserves all Vehicle fields", async () => {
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
		vi.resetModules();
		const writer = await import("@inventory/database");
		let committed: Awaited<
			ReturnType<typeof import("../actions/history.server").appendAction>
		>;
		try {
			const { appendAction } = await import("../actions/history.server");
			committed = await appendAction(
				{ id: id(21) },
				{ ...target, status: "dismissed" },
			);
		} finally {
			await writer.db.destroy();
		}
		vi.resetModules();
		const fresh = await import("@inventory/database");
		try {
			expect(fresh.db).not.toBe(writer.db);
			const { listActions } = await import("../actions/history.server");
			expect(await listActions({ id: id(21) }, target)).toEqual([
				committed,
				...expected,
			]);
		} finally {
			await fresh.db.destroy();
		}
	} finally {
		await recoverFixtures();
	}
});

it("serves local Swagger UI and documents protected photo reads", async () => {
	const docs = await api({
		request: new Request("http://localhost:3000/api/v1/docs"),
	});
	expect(docs.status).toBe(200);
	expect(await docs.text()).toContain("/api/v1/openapi.json");
	const doc = await get("/openapi.json", "");
	expect(
		doc.paths["/vehicle-photo"].get.responses[200].content["image/webp"],
	).toBeTruthy();
});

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
