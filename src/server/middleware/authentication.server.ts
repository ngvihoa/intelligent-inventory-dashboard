import { managerService } from "../../auth/service.server";
import { errorResponse } from "./error-handler.server";
export async function authenticate(
	request: Request,
	url: URL,
	headers: Record<string, string>,
) {
	const manager = await managerService().getManager(request.headers);
	if (!manager) return errorResponse(401, headers);
	if (request.method === "POST") {
		if (request.headers.get("origin") !== managerService().origin)
			return errorResponse(403, headers);
		if (
			url.search ||
			request.headers
				.get("content-type")
				?.split(";")[0]
				.trim()
				.toLowerCase() !== "application/json"
		)
			return errorResponse(400, headers);
	}
	return manager;
}
