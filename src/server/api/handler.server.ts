import { randomUUID } from "node:crypto";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { document } from "../docs/openapi.server";
import { swagger } from "../docs/swagger.server";
import { authenticate } from "../middleware/authentication.server";
import {
	errorResponse,
	errors,
	internalError,
} from "../middleware/error-handler.server";
import { router } from "./router.server";
import { vehiclePhoto } from "./vehicle-photos.server";
export const prefix = "/api/v1";
const handler = new OpenAPIHandler(router, {
	customErrorResponseBodyEncoder: (error) => ({
		error: errors[error.status] ?? errors[500],
	}),
});
export async function api({ request }: { request: Request }) {
	const requestId = randomUUID();
	const headers = { "cache-control": "no-store", "x-request-id": requestId };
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
			return await vehiclePhoto(request, url, headers);
		}
		const manager = await authenticate(request, url, headers);
		if (manager instanceof Response) return manager;
		const { response } = await handler.handle(request, {
			prefix,
			context: { manager, params: url.searchParams },
		});
		if (!response) return errorResponse(404, headers);
		if (response.status >= 500) throw new Error("API failure");
		for (const [name, value] of Object.entries(headers))
			response.headers.set(name, value);
		return response;
	} catch {
		return internalError(request, headers);
	}
}
