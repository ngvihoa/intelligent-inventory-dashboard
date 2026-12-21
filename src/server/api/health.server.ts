import { checkDatabaseConnection } from "@inventory/database";
import { managerService } from "../../auth/service.server";
export function health() {
	return Response.json({ status: "ok" });
}
export async function ready() {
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
}
