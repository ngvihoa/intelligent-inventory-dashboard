import { DealershipAccessDenied } from "../../inventory/access.server";
import {
	photoRequest,
	readVehiclePhoto,
	SignInRequired,
} from "../../inventory/photos.server";
import { errorResponse } from "../middleware/error-handler.server";
export async function vehiclePhoto(
	request: Request,
	url: URL,
	headers: Record<string, string>,
) {
	const fail = (status: number) => errorResponse(status, headers);
	const input = photoRequest.safeParse(Object.fromEntries(url.searchParams));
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
		if ((error as NodeJS.ErrnoException)?.code === "ENOENT") return fail(404);
		throw error;
	}
}
