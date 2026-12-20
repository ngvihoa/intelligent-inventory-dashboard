import { expect, it } from "vitest";
import data from "../../catalog.json";
import { catalog, schema } from "./catalog";

it("loads sourced model-year variants offline", () => {
	expect(catalog).toHaveLength(15);
	const models = catalog.flatMap((m) => m.models);
	expect(models).toHaveLength(58);
	expect(models.flatMap((m) => m.trims)).toHaveLength(136);
});
it("rejects ambiguous or incompatible catalog rows", () => {
	const make = data[0],
		model = make.models[0],
		trim = model.trims[0];
	for (const trims of [
		[trim, trim],
		[[...trim.slice(0, 5), "electric", 1496, null]],
	]) {
		expect(
			schema.safeParse([{ ...make, models: [{ ...model, trims }] }]).success,
		).toBe(false);
	}
	expect(schema.safeParse([make, make]).success).toBe(false);
});
