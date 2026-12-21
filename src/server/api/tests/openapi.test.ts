import { expect, it, vi } from "vitest";
import { api, prefix } from "../handler.server";
import { endpoint, get } from "./helpers";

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

it("documents proposal permissions and required fields", async () => {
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
