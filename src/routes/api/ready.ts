import { createFileRoute } from "@tanstack/react-router";
import { ready } from "../../server/api/health.server";
export const Route = createFileRoute("/api/ready")({
	server: { handlers: { GET: ready } },
});
