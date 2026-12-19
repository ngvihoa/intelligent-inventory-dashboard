import { createFileRoute } from "@tanstack/react-router";
import { checkDatabaseConnection } from "@inventory/database";

export const Route = createFileRoute("/api/ready")({
	server: {
		handlers: {
			GET: async () => {
				try {
					await checkDatabaseConnection();
					return Response.json({ status: "ready", database: "ok" });
				} catch {
					return Response.json(
						{ status: "not_ready", database: "unavailable" },
						{ status: 503 },
					);
				}
			},
		},
	},
});
