import { db } from "@inventory/database";
import { afterAll, expect, it, vi } from "vitest";
import { recoverFixtures } from "../testFixtures";
import { appendAction, listActions } from "./history.server";

const id = (suffix: number) => `00000000-0000-4000-8000-0000000000${suffix}`;
const target = { dealershipId: id(11), vehicleId: id(88) };
it("rejects invalid direct service calls through the returned promise", async () => {
	const manager = { id: id(21) };
	await expect(
		listActions(manager, { ...target, vehicleId: "bad" }),
	).rejects.toMatchObject({ name: "ZodError" });
	await expect(
		appendAction(manager, { ...target, status: "completed", note: " " }),
	).rejects.toMatchObject({ name: "ZodError" });
});

afterAll(() => db.destroy());
it("retains an attributed proposal across database connections", async () => {
	await recoverFixtures();
	await db
		.insertInto("vehicles")
		.values({
			id: target.vehicleId,
			dealership_id: target.dealershipId,
			stock_number: "ACTION-88",
			stocked_on: "2000-01-01",
			status: "reserved",
		})
		.execute();
	try {
		vi.resetModules();
		const writer = await import("@inventory/database");
		let committed: Awaited<
			ReturnType<typeof import("./history.server").appendAction>
		>;
		try {
			const { appendAction } = await import("./history.server");
			committed = await appendAction(
				{ id: id(21) },
				{ ...target, status: "dismissed" },
			);
		} finally {
			await writer.db.destroy();
		}
		vi.resetModules();
		const fresh = await import("@inventory/database");
		try {
			expect(fresh.db).not.toBe(writer.db);
			const { listActions } = await import("./history.server");
			expect(await listActions({ id: id(21) }, target)).toEqual([committed]);
		} finally {
			await fresh.db.destroy();
		}
	} finally {
		await recoverFixtures();
	}
});
