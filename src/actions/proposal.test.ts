import { expect, it } from "vitest";
import { proposal } from "./proposal";

const input = {
	dealershipId: "00000000-0000-4000-8000-000000000011",
	vehicleId: "00000000-0000-4000-8000-000000000088",
	status: "proposed",
};
it("accepts independent decisions and trims optional notes", () => {
	for (const status of ["proposed", "in_progress", "completed", "dismissed"])
		expect(proposal.parse({ ...input, status }).status).toBe(status);
	expect(
		proposal.parse({ ...input, note: ` ${"x".repeat(998)} ` }).note,
	).toHaveLength(998);
});
it.each([
	{ status: "sold" },
	{ note: " " },
	{ note: null },
	{ note: "x".padEnd(1001) },
	{ note: "x".repeat(1001) },
	{ note: "\0" },
	{ note: "\ud800" },
	{ managerId: input.vehicleId },
])("rejects invalid proposal %o", (invalid) => {
	expect(proposal.safeParse({ ...input, ...invalid }).success).toBe(false);
});
