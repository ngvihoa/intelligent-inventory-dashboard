import { createFileRoute } from "@tanstack/react-router";
import { api } from "../../../server/api/handler.server";
export const Route = createFileRoute("/api/v1/$")({
	server: { handlers: { GET: api, POST: api } },
});
