import { z } from "zod";
import { listDealerships } from "../../inventory/access.server";
import { procedure } from "./procedure.server";
export const dealerships = procedure
	.route({
		method: "GET",
		path: "/dealerships",
		summary: "List the signed-in Manager's Dealerships",
	})
	.input(z.strictObject({}))
	.output(
		z.array(z.object({ id: z.uuid(), name: z.string(), timezone: z.string() })),
	)
	.handler(({ context }) => listDealerships(context.manager));
