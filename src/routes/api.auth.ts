import { createFileRoute } from "@tanstack/react-router";
import { managerAuth } from "../auth/manager.server";

const handle = managerAuth();
function authenticate({ request }: { request: Request }) {
	return handle(request);
}

export const Route = createFileRoute("/api/auth")({
	server: { handlers: { GET: authenticate, POST: authenticate } },
});
