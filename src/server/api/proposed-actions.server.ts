import { ORPCError } from "@orpc/server";
import { z } from "zod";
import {
	appendAction,
	listActions,
	VehicleNotFound,
} from "../../actions/history.server";
import { actionStatus, proposal, scope } from "../../actions/proposal";
import { DealershipAccessDenied } from "../../inventory/access.server";
import { procedure } from "./procedure.server";
export const action = z.object({
	id: z.uuid(),
	managerId: z.uuid(),
	managerName: z.string(),
	status: actionStatus,
	note: z.string().nullable(),
	createdAt: z.iso.datetime(),
});
const actions = procedure
	.errors({ FORBIDDEN: { status: 403 }, NOT_FOUND: { status: 404 } })
	.use(async ({ next }) => {
		try {
			return await next();
		} catch (error) {
			if (error instanceof DealershipAccessDenied)
				throw new ORPCError("FORBIDDEN");
			if (error instanceof VehicleNotFound) throw new ORPCError("NOT_FOUND");
			throw error;
		}
	});
export const proposedActions = {
	listActions: actions
		.route({
			method: "GET",
			path: "/proposed-actions",
			summary: "List Vehicle decisions by timestamp then ID descending",
		})
		.input(scope)
		.output(z.array(action))
		.handler(({ context, input }) => listActions(context.manager, input)),
	appendAction: actions
		.route({
			method: "POST",
			path: "/proposed-actions",
			summary: "Append a decision, including on replay",
			description:
				"Same-origin JSON only. Optional note must contain at most 1000 UTF-16 units before trimming and nonblank text. The session determines the Manager.",
		})
		.input(proposal)
		.output(action)
		.handler(({ context, input }) => appendAction(context.manager, input)),
};
