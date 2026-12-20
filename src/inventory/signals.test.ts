import { expect, it } from "vitest";
import { businessDate } from "./signals";

it.each([89, 90, 91])("classifies %i calendar days across DST", (days) => {
	const date = businessDate(
		new Date("2026-04-02T04:00:00Z"),
		"America/New_York",
	);
	const stockedOn = `2026-01-0${92 - days}`;
	expect(date.agingBefore).toBe("2026-01-02");
	expect(date.signals(stockedOn, true)).toEqual({
		daysInStock: days,
		aging: days === 91 ? { reason: "In stock 91 days" } : null,
		missingPhotos: null,
	});
});
it("changes age at dealership midnight", () => {
	const at = (instant: string) =>
		businessDate(new Date(instant), "Asia/Ho_Chi_Minh").signals(
			"2026-01-01",
			false,
		);
	expect(at("2026-04-01T16:59:59Z").aging).toBeNull();
	expect(at("2026-04-01T17:00:00Z")).toMatchObject({
		aging: { reason: "In stock 91 days" },
		missingPhotos: { reason: "No listing photos" },
	});
});
it("freezes age at local midnight and retires both signals on sale", () => {
	const date = businessDate(new Date("2026-12-20"), "Asia/Ho_Chi_Minh");
	expect(
		date.signals("2026-01-01", false, new Date("2026-04-01T17:00:00Z")),
	).toEqual({ daysInStock: 91, aging: null, missingPhotos: null });
});
it("does not invent a sale date for historical stock", () => {
	expect(
		businessDate(new Date("2026-12-20"), "UTC").signals(
			"2025-01-01",
			false,
			null,
			true,
		),
	).toEqual({ daysInStock: null, aging: null, missingPhotos: null });
});
