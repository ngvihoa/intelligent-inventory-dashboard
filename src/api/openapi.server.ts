import { OpenAPIGenerator } from "@orpc/openapi";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { router } from "./router.server";

const generator = new OpenAPIGenerator({
	schemaConverters: [new ZodToJsonSchemaConverter()],
});
export async function document(prefix: string, errors: Record<number, string>) {
	const doc = await generator.generate(router, {
		info: {
			title: "Inventory API",
			version: "1.0.0",
			description:
				"Sign in with email OTP at /api/auth. Send the session cookie on each read. Supply each documented query parameter at most once. Invalid input returns 400, missing or expired sessions 401, unknown routes 404 (not_found) and internal errors 500. Read-only operations have no write conflicts (409).",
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
		400: "Invalid or repeated query parameter",
		401: "Missing, invalid or expired Manager session",
		403: "Unknown or unassigned Dealership",
		500: "Internal server error",
	};
	for (const path of Object.values(doc.paths ?? {})) {
		const operation = path?.get;
		if (!operation) continue;
		for (const parameter of operation.parameters ?? []) {
			if ("in" in parameter && parameter.in === "query")
				parameter.allowEmptyValue = false;
		}
		for (const [code, response] of Object.entries(operation.responses ?? {})) {
			if (response && "description" in response && descriptions[code])
				response.description = descriptions[code];
		}
	}
	return doc;
}
