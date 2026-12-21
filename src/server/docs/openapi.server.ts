import { OpenAPIGenerator } from "@orpc/openapi";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { router } from "../api/router.server";

const generator = new OpenAPIGenerator({
	schemaConverters: [new ZodToJsonSchemaConverter()],
});
export async function document(prefix: string, errors: Record<number, string>) {
	const doc = await generator.generate(router, {
		info: {
			title: "Inventory API",
			version: "1.0.0",
			description:
				"Sign in with email OTP at /api/auth. Send the session cookie on each request. Supply each documented query parameter at most once. Invalid input returns 400, missing or expired sessions 401, unknown routes 404 (not_found) and internal errors 500. Replays create separate decisions without a 409 conflict.",
		},
		servers: [{ url: prefix }],
		security: [{ managerSession: [] }],
		components: {
			securitySchemes: {
				managerSession: {
					type: "apiKey",
					in: "cookie",
					name:
						new URL(process.env.BETTER_AUTH_URL || "http://localhost")
							.protocol === "https:"
							? "__Secure-better-auth.session_token"
							: "better-auth.session_token",
				},
			},
		},
		customErrorResponseBodySchema: (_, status) => ({
			type: "object",
			required: ["error"],
			properties: { error: { type: "string", enum: [errors[status]] } },
		}),
	});

	const descriptions: Record<string, string> = {
		400: "Invalid input or repeated query parameter",
		401: "Missing, invalid or expired Manager session",
		403: "Unknown or unassigned Dealership",
		404: "Vehicle outside requested Dealership or missing",
		500: "Internal server error",
	};
	for (const path of Object.values(doc.paths ?? {})) {
		for (const operation of [path?.get, path?.post]) {
			if (!operation) continue;
			for (const parameter of operation.parameters ?? []) {
				if ("in" in parameter && parameter.in === "query")
					parameter.allowEmptyValue = false;
			}
			for (const [code, response] of Object.entries(
				operation.responses ?? {},
			)) {
				if (response && "description" in response && descriptions[code])
					response.description =
						code === "403" && operation === path?.post
							? "Unknown or unassigned Dealership or invalid write origin"
							: descriptions[code];
			}
		}
	}
	doc.paths ??= {};
	doc.paths["/vehicle-photo"] = {
		get: {
			summary: "View a Vehicle photo",
			description:
				"Requires current Dealership Membership. Remote storage redirects to a short-lived signed URL.",
			parameters: ["dealershipId", "vehicleId", "photoId", "variant"].map(
				(name) => ({
					name,
					in: "query" as const,
					required: true,
					schema:
						name === "variant"
							? { type: "string" as const, enum: ["thumbnail", "full"] }
							: { type: "string" as const, format: "uuid" },
				}),
			),
			responses: {
				200: {
					description: "Vehicle image",
					content: {
						"image/webp": { schema: { type: "string", format: "binary" } },
					},
				},
				302: { description: "Temporary redirect to image storage" },
				400: { description: descriptions[400] },
				401: { description: descriptions[401] },
				403: { description: "Photo outside authorized scope" },
				404: { description: "Image file unavailable" },
				500: { description: descriptions[500] },
			},
		},
	};
	return doc;
}
