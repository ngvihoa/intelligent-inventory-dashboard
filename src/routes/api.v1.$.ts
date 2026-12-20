import { createFileRoute } from "@tanstack/react-router";
import { api } from "../api/http.server";
export const Route = createFileRoute("/api/v1/$")({
	server: { handlers: { GET: api, POST: api } },
});
