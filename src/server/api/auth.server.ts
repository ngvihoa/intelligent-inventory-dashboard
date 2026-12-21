import { managerAuth } from "../../auth/manager.server";

const handle = managerAuth();
export function handleAuth({ request }: { request: Request }) {
	return handle(request);
}
