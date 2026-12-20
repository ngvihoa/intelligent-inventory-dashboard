import { expect, it } from "vitest";
import { generate, variants } from "./generate";

const date = "2026-12-20";
it("reproduces small allocations from explicit inputs", () => {
	const sample = generate({ size: 5, date });
	expect(sample).toHaveLength(5);
	expect(generate({ size: 5, date })).toEqual(sample);
	expect(generate({ size: 5, date, seed: 1 })).not.toEqual(sample);
	expect(() => generate({ size: -1 })).toThrow();
});
it("allocates correlated stock and photo plans without changing the requested totals", () => {
	const rows = generate({ date });
	const vehicles = rows.map((r) => r.vehicle);
	const ages = vehicles.map((v) =>
		Math.floor(
			((v.sold_at?.getTime() ?? Date.parse(date)) - Date.parse(v.stocked_on)) /
				86400000,
		),
	);
	expect(
		[30, 60, 90, 120, 180, 365].map(
			(n) => ages.filter((age) => age <= n).length,
		),
	).toEqual([175, 300, 400, 460, 490, 500]);
	for (const age of [89, 90, 91])
		expect(vehicles.some((v, i) => ages[i] === age && !v.sold_at)).toBe(true);
	expect(
		[0, 1, 2].map((n) => rows.filter((r) => r.plannedPhotos <= n).length),
	).toEqual([75, 250, 500]);
	expect(
		rows.some((r, i) => !r.plannedPhotos && ages[i] > 90 && !r.vehicle.sold_at),
	).toBe(true);
	expect(
		["in_stock", "reserved", "sold"].map(
			(s) => vehicles.filter((v) => v.status === s).length,
		),
	).toEqual([425, 50, 25]);
	expect(vehicles.filter((v) => v.condition === "used")).toHaveLength(150);
	expect(new Set(vehicles.map((v) => v.dealership_id)).size).toBe(8);
	expect(new Set(vehicles.map((v) => v.vin)).size).toBe(500);
	expect(vehicles.some((v) => v.asking_price < v.acquisition_cost)).toBe(true);
	expect(
		rows.filter((r, i) => !r.plannedPhotos && ages[i] <= 30).length,
	).toBeGreaterThan(25);
	const trims = new Set(variants.map((v) => v.trim.id));
	for (const v of vehicles) {
		expect(trims.has(v.trim_id)).toBe(true);
		expect(v.vin).toMatch(/^[A-HJ-NPR-Z0-9]{17}$/);
		expect(v.manufacture_year).toBeLessThanOrEqual(
			Number(v.stocked_on.slice(0, 4)),
		);
		expect(v.asking_price).toBeLessThanOrEqual(v.original_asking_price);
		expect(v.mileage_km < 100).toBe(v.condition === "new");
	}
});
