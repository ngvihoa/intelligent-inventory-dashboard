import { ORPCError, os } from "@orpc/server";
import { z } from "zod";
import {
	appendAction,
	listActions,
	VehicleNotFound,
} from "../actions/history.server";
import { actionStatus, proposal, scope } from "../actions/proposal";
import {
	DealershipAccessDenied,
	listDealerships,
	type Manager,
} from "../inventory/access.server";
import { inventorySearch, listInventory } from "../inventory/query.server";

const action = z.object({
	id: z.uuid(),
	managerId: z.uuid(),
	managerName: z.string(),
	status: actionStatus,
	note: z.string().nullable(),
	createdAt: z.iso.datetime(),
});
const status = z.enum(["in_stock", "reserved", "sold"]);
const flag = z
	.enum(["true", "false"])
	.transform((value) => value === "true")
	.optional();
const page = z
	.string()
	.regex(/^[1-9][0-9]{0,12}$/)
	.transform(Number)
	.optional()
	.describe("One-based page, default 1 (maximum 13 digits)");
const pageSize = z
	.string()
	.regex(/^([1-9][0-9]?|100)$/)
	.transform(Number)
	.optional()
	.describe("1–100, default 25");
const signal = z.object({ reason: z.string() }).nullable();
const vehicle = z.object({
	id: z.uuid(),
	stockNumber: z.string(),
	askingPrice: z.string().nullable(),
	year: z.int().nullable(),
	mileageKm: z.int().nullable(),
	status,
	stockedOn: z.iso.date(),
	soldAt: z.iso.datetime().nullable(),
	make: z.string().nullable(),
	model: z.string().nullable(),
	trim: z.string().nullable(),
	photoIds: z.array(z.uuid()),
	daysInStock: z.int().nullable(),
	aging: signal,
	missingPhotos: signal,
	latestProposedAction: action.nullable(),
});
const procedure = os
	.$context<{ manager: Manager; params: URLSearchParams }>()
	.errors({
		BAD_REQUEST: { status: 400 },
		UNAUTHORIZED: { status: 401 },
		INTERNAL_SERVER_ERROR: { status: 500 },
	})
	.use(({ context, next }) => {
		// Validate the raw keys only after oRPC matches a route, before nested decoding can hide duplicates.
		const seen = new Set<string>();
		for (const key of context.params.keys()) {
			if (seen.has(key) || !key || /[.[\]]/.test(key))
				throw new ORPCError("BAD_REQUEST");
			seen.add(key);
		}
		return next();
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
export const router = {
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
	dealerships: procedure
		.route({
			method: "GET",
			path: "/dealerships",
			summary: "List the signed-in Manager's Dealerships",
		})
		.input(z.strictObject({}))
		.output(
			z.array(
				z.object({ id: z.uuid(), name: z.string(), timezone: z.string() }),
			),
		)
		.handler(({ context }) => listDealerships(context.manager)),
	inventory: procedure
		.route({
			method: "GET",
			path: "/inventory",
			summary: "List an assigned Dealership's Vehicles, oldest first",
			description:
				"Unknown and unassigned Dealerships both return 403. No matching Vehicles returns an empty page.",
		})
		.errors({ FORBIDDEN: { status: 403 } })
		.input(
			z.strictObject({
				dealershipId: z.uuid(),
				search: inventorySearch,
				status: status.optional(),
				makeId: z.uuid().optional(),
				modelId: z.uuid().optional(),
				agingOnly: flag,
				missingPhotosOnly: flag,
				page,
				pageSize,
			}),
		)
		.output(
			z.object({
				page: z.int().positive(),
				pageSize: z.int().min(1).max(100),
				summary: z
					.object({
						total: z.int().nonnegative(),
						aging: z.int().nonnegative(),
						missingPhotos: z.int().nonnegative(),
					})
					.describe(
						"Unfiltered dealership counts. Total includes sold vehicles. Both signals exclude sales.",
					),
				catalog: z
					.array(
						z.object({
							makeId: z.uuid(),
							make: z.string(),
							modelId: z.uuid(),
							model: z.string(),
						}),
					)
					.describe(
						"Make and model choices in this dealership before filtering.",
					),
				hasNextPage: z.boolean(),
				vehicles: z.array(vehicle),
			}),
		)
		.handler(async ({ context, input }) => {
			try {
				const result = await listInventory(context.manager, input);
				return {
					...result,
					vehicles: result.vehicles.map((v) => ({
						...v,
						soldAt: v.soldAt?.toISOString() ?? null,
					})),
				};
			} catch (error) {
				if (error instanceof DealershipAccessDenied)
					throw new ORPCError("FORBIDDEN");
				throw error;
			}
		}),
};
