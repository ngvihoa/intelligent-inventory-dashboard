import { createFileRoute } from "@tanstack/react-router";
import { managerAuth } from "../auth/manager.server";

let handle: ReturnType<typeof managerAuth> | undefined;
function authenticate({ request }: { request: Request }) {
	handle ??= managerAuth();
	return handle(request);
}

export const Route = createFileRoute("/api/auth")({
	server: { handlers: { GET: authenticate, POST: authenticate } },
});
