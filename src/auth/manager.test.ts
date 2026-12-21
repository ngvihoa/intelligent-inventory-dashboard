import { authPool } from "@inventory/database";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { managerAuth } from "./manager.server";
import { createManagerService } from "./service.server";

const origin = "http://localhost:3000";
const email = "linh.nguyen@example.test";
const deliver = vi.fn(async (_email: string, _otp: string) => {});
const service = createManagerService(deliver);
const handle = managerAuth(() => service);
function call(body?: object, cookie = "", handler = handle) {
	return handler(
		new Request(`${origin}/api/auth`, {
			method: body ? "POST" : "GET",
			headers: { origin, cookie, "content-type": "application/json" },
			body: JSON.stringify(body),
		}),
	);
}
const send = { action: "send", email };
const verify = (code: string) => call({ action: "verify", email, code });
async function issue() {
	expect((await call(send)).status).toBe(200);
	return deliver.mock.calls[0][1];
}

beforeEach(async () => {
	if (
		process.env.DATABASE_URL !==
		"postgres://inventory:inventory@127.0.0.1:55433/inventory_test"
	)
		throw Error("Use local inventory_test only");
	await authPool.query("truncate auth_sessions, auth_verifications, otp_sends");
	deliver.mockClear();
});
afterAll(async () => {
	await authPool.end();
});

it("delivers through Mailpit and creates only one session for concurrent submissions", async () => {
	const mailbox = "http://127.0.0.1:8026/api/v1";
	const memberships = async () =>
		(
			await authPool.query(
				"select manager_id, dealership_id from dealership_memberships order by manager_id, dealership_id",
			)
		).rows;
	const before = await memberships();
	async function inbox(): Promise<{ ID: string }[]> {
		const response = await fetch(`${mailbox}/search?query=to:${email}`);
		return (await response.json()).messages;
	}
	const previous = new Set((await inbox()).map((message) => message.ID));
	expect((await call(send, "", managerAuth())).status).toBe(200);
	const fresh = (await inbox()).find((message) => !previous.has(message.ID));
	if (!fresh) throw Error("No new Mailpit message");
	const message = await (await fetch(`${mailbox}/message/${fresh.ID}`)).json();
	const code = message.Text.match(/\b\d{6}\b/)[0];
	const results = await Promise.all([verify(code), verify(code)]);
	expect(results.map((result) => result.status).sort()).toEqual([200, 401]);
	const response = results.find((result) => result.ok);
	expect(await response?.json()).toEqual({ ok: true });
	expect(await memberships()).toEqual(before);
	expect(response?.headers.get("cache-control")).toBe("no-store");
	const header = response?.headers.get("set-cookie") ?? "";
	expect(/; HttpOnly/i.test(header)).toBe(true);
	expect(/; SameSite=Lax/i.test(header)).toBe(true);
	const cookie = header.split(";")[0];
	expect(
		(await (await call(undefined, cookie)).json()).manager.name,
	).toBeTruthy();
	expect((await verify(code)).status).toBe(401);
	expect((await call({ action: "logout" }, cookie)).ok).toBe(true);
	expect(await (await call(undefined, cookie)).json()).toEqual({
		manager: null,
	});
});
it("rejects invalid input and never provisions unknown Managers", async () => {
	const unknown = "unknown@example.test";
	expect((await call({ ...send, email: "bad" })).status).toBe(400);
	expect((await call({ ...send, email: unknown })).status).toBe(200);
	expect(deliver).not.toHaveBeenCalled();
	expect(
		(await call({ action: "verify", email: unknown, code: "123456" })).status,
	).toBe(401);
	expect(
		(
			await authPool.query("select id from auth_users where email=$1", [
				unknown,
			])
		).rowCount,
	).toBe(0);
});
it("rejects expired codes", async () => {
	const code = await issue();
	await authPool.query(
		`update auth_verifications set "expiresAt"=now() - interval '1 minute'`,
	);
	expect((await verify(code)).status).toBe(401);
});
it("locks out after three incorrect attempts", async () => {
	const code = await issue();
	for (let index = 0; index < 3; index++)
		expect((await verify(code === "000000" ? "111111" : "000000")).status).toBe(
			401,
		);
	expect((await verify(code)).status).toBe(401);
});
it("limits sends across instances", async () => {
	for (let index = 0; index < 3; index++) await issue();
	expect(
		(
			await call(
				send,
				"",
				managerAuth(() => createManagerService(deliver)),
			)
		).status,
	).toBe(429);
	expect(deliver).toHaveBeenCalledTimes(3);
	await authPool.query(
		"update otp_sends set started_at=now()-interval '1 minute'",
	);
	expect((await call(send)).status).toBe(200);
	expect(deliver).toHaveBeenCalledTimes(4);
});
it("logs delivery failure without secrets", async () => {
	const log = vi.spyOn(console, "error").mockImplementation(() => {});
	try {
		deliver.mockRejectedValueOnce(Error("sensitive"));
		const response = await call(send);
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ ok: true });
		expect(log).toHaveBeenCalledWith({
			event: "auth.delivery_failed",
			requestId: response.headers.get("x-request-id"),
		});
		expect(JSON.stringify(log.mock.calls)).not.toContain("sensitive");
	} finally {
		log.mockRestore();
	}
});
it.each([
	400, 500,
])("logs logout failure %i without treating it as an OTP error", async (status) => {
	const log = vi.spyOn(console, "error").mockImplementation(() => {});
	try {
		const handler = managerAuth(() => ({
			...service,
			logout: async () => new Response(null, { status }),
		}));
		const response = await call({ action: "logout" }, "", handler);
		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({ error: "unavailable" });
		expect(log).toHaveBeenCalledWith({
			event: "auth.request_failed",
			requestId: response.headers.get("x-request-id"),
		});
	} finally {
		log.mockRestore();
	}
});
it("rejects missing and cross-site origins before delivery", async () => {
	for (const headers of [
		new Headers(),
		new Headers({ origin: "https://other.example" }),
	]) {
		const response = await handle(
			new Request(`${origin}/api/auth`, {
				method: "POST",
				headers,
				body: JSON.stringify(send),
			}),
		);
		expect(response.status).toBe(403);
	}
	expect(deliver).not.toHaveBeenCalled();
});
it("stores no plaintext code and accepts only the latest code with surrounding whitespace", async () => {
	const first = await issue();
	const stored = await authPool.query("select value from auth_verifications");
	expect(stored.rowCount).toBe(1);
	expect(stored.rows[0].value.split(":")[0] === first).toBe(false);
	expect((await call(send)).status).toBe(200);
	const latest = deliver.mock.calls[1][1];
	if (first !== latest) expect((await verify(first)).status).toBe(401);
	expect((await verify(` ${latest} `)).status).toBe(200);
});
