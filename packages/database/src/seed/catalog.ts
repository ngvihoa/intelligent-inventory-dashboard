import { z } from "zod";
import data from "../../catalog.json";

export const fuels = [
	"petrol",
	"diesel",
	"hybrid",
	"plug_in_hybrid",
	"electric",
] as const;
export const transmissions = [
	"manual",
	"automatic",
	"cvt",
	"dct",
	"single_speed",
] as const;
export const drives = ["fwd", "rwd", "awd", "4wd"] as const;
export const bodies = [
	"sedan",
	"hatchback",
	"suv",
	"crossover",
	"mpv",
	"pickup",
	"coupe",
	"convertible",
	"wagon",
	"van",
] as const;
const label = z.string().trim().min(1).max(120);
const positive = z.int().positive();
const trim = z
	.tuple([
		label,
		z.int().min(1990).max(2100),
		positive,
		z.enum(transmissions),
		z.enum(drives),
		z.enum(fuels),
		positive.nullable(),
		z.number().positive().nullable(),
	])
	.transform(
		([
			name,
			model_year,
			millions,
			transmission,
			drivetrain,
			fuel_type,
			engine_displacement_cc,
			battery,
		]) => ({
			name,
			model_year,
			reference: millions * 1_000_000,
			transmission,
			drivetrain,
			fuel_type,
			engine_displacement_cc,
			battery_capacity_kwh: battery,
		}),
	)
	.refine((t) =>
		t.fuel_type === "electric"
			? t.engine_displacement_cc === null &&
				t.battery_capacity_kwh !== null &&
				t.transmission === "single_speed"
			: t.engine_displacement_cc !== null &&
				t.transmission !== "single_speed" &&
				(!t.battery_capacity_kwh || t.fuel_type.includes("hybrid")),
	);
function unique(keys: string[]) {
	return new Set(keys).size === keys.length;
}
const model = z.strictObject({
	model: label,
	body: z.enum(bodies),
	seats: positive.max(12),
	trims: z
		.array(trim)
		.nonempty()
		.refine((rows) =>
			unique(rows.map((t) => JSON.stringify([t.name, t.model_year]))),
		),
});
const make = z.strictObject({
	make: label,
	source: z.url({ protocol: /^https$/ }),
	models: z
		.array(model)
		.nonempty()
		.refine((rows) => unique(rows.map((m) => m.model))),
});
export const schema = z
	.array(make)
	.nonempty()
	.refine((rows) => unique(rows.map((m) => m.make)));
export const catalog = schema.parse(data);
