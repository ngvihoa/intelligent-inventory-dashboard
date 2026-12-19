import { checkDatabaseConnection } from "@inventory/database";
import { createFileRoute } from "@tanstack/react-router";
import { managerService } from "../auth/service.server";

export const Route = createFileRoute("/api/ready")({
	server: {
		handlers: {
			GET: async () => {
				try {
					await checkDatabaseConnection();
				} catch {
					return Response.json(
						{ status: "not_ready", database: "unavailable" },
						{ status: 503 },
					);
				}
				try {
					managerService();
					return Response.json({ status: "ready", database: "ok" });
				} catch {
					return Response.json(
						{ status: "not_ready", database: "ok", auth: "misconfigured" },
						{ status: 503 },
					);
				}
			},
		},
	},
});
