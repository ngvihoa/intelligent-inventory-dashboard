import { OpenAPIGenerator } from "@orpc/openapi";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { router } from "./router.server";

const generator = new OpenAPIGenerator({
	schemaConverters: [new ZodToJsonSchemaConverter()],
});
export function document(prefix: string, errors: Record<number, string>) {
	return generator.generate(router, {
		info: {
			title: "Inventory API",
			version: "1.0.0",
			description:
				"Sign in with email OTP at /api/auth. Send the session cookie on each read. Supply each documented query parameter at most once. Invalid input returns 400, missing or expired sessions 401, unknown routes 404 and internal errors 500. Read-only operations have no write conflicts (409).",
		},
		servers: [{ url: prefix }],
		security: [{ managerSession: [] }],
		components: {
			securitySchemes: {
				managerSession: {
					type: "apiKey",
					in: "cookie",
					name: process.env.BETTER_AUTH_URL?.startsWith("https:")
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
}
