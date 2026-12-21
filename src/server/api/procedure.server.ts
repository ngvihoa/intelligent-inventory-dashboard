import { ORPCError, os } from "@orpc/server";
import type { Manager } from "../../inventory/access.server";
export const procedure = os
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
