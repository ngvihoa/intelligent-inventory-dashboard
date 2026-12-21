export const errors: Record<number, string> = {
	400: "invalid_input",
	401: "unauthorized",
	403: "forbidden",
	404: "not_found",
	500: "internal_error",
};
export function errorResponse(status: number, headers: Record<string, string>) {
	return Response.json({ error: errors[status] }, { status, headers });
}
export function internalError(
	request: Request,
	headers: Record<string, string>,
) {
	console.error({
		event: "inventory.request_failed",
		method: request.method,
		requestId: headers["x-request-id"],
	});
	return errorResponse(500, headers);
}
