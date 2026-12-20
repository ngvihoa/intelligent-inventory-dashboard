import { randomUUID } from "node:crypto";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { managerService } from "../auth/service.server";
import { document } from "./openapi.server";
import { router } from "./router.server";

export const prefix = "/api/v1";
export const errors: Record<number, string> = {
	400: "invalid_input",
	401: "unauthorized",
	403: "forbidden",
	404: "not_found",
	500: "internal_error",
};
const handler = new OpenAPIHandler(router, {
	customErrorResponseBodyEncoder: (error) => ({
		error: errors[error.status] ?? errors[500],
	}),
});
export async function api({ request }: { request: Request }) {
	const requestId = randomUUID();
	const headers = { "cache-control": "no-store", "x-request-id": requestId };
	const fail = (status: number) =>
		Response.json({ error: errors[status] }, { status, headers });
	try {
		const url = new URL(request.url);
		if (url.pathname === `${prefix}/openapi.json`)
			return Response.json(await document(prefix, errors), { headers });
		const manager = await managerService().getManager(request.headers);
		if (!manager) return fail(401);
		const params = url.searchParams;
		const seen = new Set<string>();
		for (const key of params.keys()) {
			if (seen.has(key) || !/^([a-zA-Z]+)$/.test(key)) return fail(400);
			seen.add(key);
		}
		const { response } = await handler.handle(request, {
			prefix,
			context: { manager },
		});
		if (!response) return fail(404);
		if (response.status >= 500) throw new Error("API failure");
		for (const [name, value] of Object.entries(headers))
			response.headers.set(name, value);
		return response;
	} catch {
		console.error({ event: "inventory.request_failed", requestId });
		return fail(500);
	}
}
