import { expect, it, vi } from "vitest";
import { managerService } from "../../../auth/service.server";
import * as signals from "../../../inventory/signals";
import { api, prefix } from "../handler.server";
import { get, inventory, linh, setupApiSessions } from "./helpers";

setupApiSessions();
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
