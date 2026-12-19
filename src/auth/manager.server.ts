import { randomUUID } from "node:crypto";
import { z } from "zod";
import { managerService } from "./service.server";

const email = z.string().trim().toLowerCase().max(320).pipe(z.email());
const input = z.discriminatedUnion("action", [
	z.strictObject({ action: z.literal("send"), email }),
	z.strictObject({
		action: z.literal("verify"),
		email,
		code: z
			.string()
			.trim()
			.regex(/^\d{6}$/),
	}),
	z.strictObject({ action: z.literal("logout") }),
]);

export function managerAuth(getService = managerService) {
	return async (request: Request) => {
		const requestId = randomUUID();
		const headers = new Headers({
			"cache-control": "no-store",
			"x-request-id": requestId,
		});
		const reply = (body: object, status = 200) =>
			Response.json(body, { status, headers });
		const unavailable = () => {
			console.error({ event: "auth.request_failed", requestId });
			return reply({ error: "unavailable" }, 503);
		};
		try {
			const service = getService();
			if (request.method === "GET")
				return reply({ manager: await service.getManager(request.headers) });
			if (request.headers.get("origin") !== service.origin)
				return reply({ error: "forbidden" }, 403);
			const parsed = input.safeParse(await request.json().catch(() => null));
			if (!parsed.success) return reply({ error: "invalid_input" }, 400);
			const data = parsed.data;
			const incoming = new Headers(request.headers);
			incoming.set("x-request-id", requestId);
			if (data.action === "send") {
				return (await service.send(data.email, incoming))
					? reply({ ok: true })
					: reply({ error: "rate_limited" }, 429);
			}
			const result =
				data.action === "logout"
					? await service.logout(incoming)
					: await service.verify(data.email, data.code, incoming);
			if (result.status >= 500 || (!result.ok && data.action === "logout"))
				return unavailable();
			if (!result.ok) return reply({ error: "invalid_code" }, 401);
			for (const cookie of result.headers.getSetCookie())
				headers.append("set-cookie", cookie);
			return reply({ ok: true });
		} catch {
			return unavailable();
		}
	};
}
