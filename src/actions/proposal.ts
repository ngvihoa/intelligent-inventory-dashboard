import { z } from "zod";
export const actionStatus = z.enum([
	"proposed",
	"in_progress",
	"completed",
	"dismissed",
]);
export const scope = z.strictObject({
	dealershipId: z.uuid(),
	vehicleId: z.uuid(),
});
export const proposal = scope.extend({
	status: actionStatus,
	note: z
		.string()
		.trim()
		.min(1)
		.max(1000)
		.refine((value) => !/[\uD800-\uDFFF]/u.test(value) && !value.includes("\0"))
		.optional(),
});
