import { randomUUID } from "node:crypto";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { managerService } from "../auth/service.server";
import { DealershipAccessDenied } from "../inventory/access.server";
import {
	photoRequest,
	readVehiclePhoto,
	SignInRequired,
} from "../inventory/photos.server";
import { document } from "./openapi.server";
import { router } from "./router.server";
import { swagger } from "./swagger.server";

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
		if (request.method === "GET" && url.pathname === `${prefix}/openapi.json`)
			return Response.json(await document(prefix, errors), { headers });
		if (
			request.method === "GET" &&
			[`${prefix}/docs`, `${prefix}/docs/`].includes(url.pathname)
		)
			return await swagger(headers);
		if (
			request.method === "GET" &&
			url.pathname === `${prefix}/vehicle-photo`
		) {
			const input = photoRequest.safeParse(
				Object.fromEntries(url.searchParams),
			);
			if (!input.success || url.searchParams.size !== 4) return fail(400);
			try {
				const image = await readVehiclePhoto(request.headers, input.data);
				if ("url" in image)
					return new Response(null, {
						status: 302,
						headers: {
							...headers,
							location: image.url,
							"referrer-policy": "no-referrer",
						},
					});
				return new Response(new Uint8Array(image.bytes), {
					headers: {
						...headers,
						"content-type": "image/webp",
						"x-content-type-options": "nosniff",
						"cross-origin-resource-policy": "same-origin",
					},
				});
			} catch (error) {
				if (error instanceof SignInRequired) return fail(401);
				if (error instanceof DealershipAccessDenied) return fail(403);
				if ((error as NodeJS.ErrnoException)?.code === "ENOENT")
					return fail(404);
				throw error;
			}
		}
		const manager = await managerService().getManager(request.headers);
		if (!manager) return fail(401);
		if (request.method === "POST") {
			if (request.headers.get("origin") !== managerService().origin)
				return fail(403);
			if (
				url.search ||
				request.headers
					.get("content-type")
					?.split(";")[0]
					.trim()
					.toLowerCase() !== "application/json"
			)
				return fail(400);
		}
		const { response } = await handler.handle(request, {
			prefix,
			context: { manager, params: url.searchParams },
		});
		if (!response) return fail(404);
		if (response.status >= 500) throw new Error("API failure");
		for (const [name, value] of Object.entries(headers))
			response.headers.set(name, value);
		return response;
	} catch {
		console.error({
			event: "inventory.request_failed",
			method: request.method,
			requestId,
		});
		return fail(500);
	}
}
