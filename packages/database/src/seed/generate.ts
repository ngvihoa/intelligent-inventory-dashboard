import { createHash } from "node:crypto";
import { en, Faker, vi } from "@faker-js/faker";
import { z } from "zod";
import { branches, id } from "./access";
import { catalog } from "./catalog";

export const config = z.strictObject({
	size: z.coerce.number().int().min(1).max(10000).default(500),
	seed: z.coerce.number().int().nonnegative().max(0xffffffff).default(42),
	date: z.iso
		.date()
		.refine((d) => d >= "2026-01-01" && d <= "2099-12-31")
		.default(() =>
			new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(
				new Date(),
			),
		),
});

function key(...parts: (string | number)[]) {
	const hex = createHash("sha256").update(JSON.stringify(parts)).digest("hex");
	return [
		hex.slice(0, 8),
		hex.slice(8, 12),
		`4${hex.slice(13, 16)}`,
		`8${hex.slice(17, 20)}`,
		hex.slice(20, 32),
	].join("-");
}
export const makes = catalog.map((m) => ({ id: key(m.make), name: m.make }));
export const models = catalog.flatMap((m) =>
	m.models.map((v) => ({
		id: key(m.make, v.model),
		name: v.model,
		make_id: key(m.make),
	})),
);
export const variants = catalog.flatMap((m) =>
	m.models.flatMap((v) =>
		v.trims.map(({ reference, ...t }) => ({
			make: m.make,
			reference,
			trim: {
				...t,
				id: key(m.make, v.model, t.name, t.model_year),
				model_id: key(m.make, v.model),
				body_type: v.body,
				seat_count: v.seats,
			},
		})),
	),
);
const day = 86400000;
const bands = [
	[0, 30, 35],
	[31, 60, 60],
	[61, 90, 80],
	[91, 120, 92],
	[121, 180, 98],
	[181, 365, 100],
];
const preferred = [
	"Toyota",
	"Mitsubishi",
	"Mazda",
	"Ford",
	"Honda",
	"Hyundai",
	"VinFast",
	"Kia",
];
const colors = [
	"Trắng",
	"Đen",
	"Bạc",
	"Xám",
	"Đỏ",
	"Xanh dương",
	"Trắng ngọc trai",
];
const money = (n: number) => Math.round(n / 1000000) * 1000000;

export function generate(input: z.input<typeof config>) {
	const { date, seed, size } = config.parse(input);
	const rng = new Faker({ locale: [vi, en] });
	rng.seed(seed);
	const int = (min: number, max: number) => rng.number.int({ min, max });
	const shuffle = <T>(values: T[]) => rng.helpers.shuffle(values);
	const count = (percent: number) => Math.round((size * percent) / 100);
	const ages = Array.from({ length: size }, (_, i) => {
		const [low, high] = bands.find(([, , end]) => i < count(end)) ?? bands[5];
		return int(low, high);
	});
	// Reserve boundary cases within their own bands before shuffling.
	if (size >= 20) ages.splice(count(80) - 2, 3, 89, 90, 91);
	const stock = shuffle(ages).map((age, i) => ({
		age,
		i,
		score: age + int(0, 120),
	}));
	const sold = new Set(
		shuffle(stock.filter((v) => v.age < 89 || v.age > 91))
			.slice(0, count(5))
			.map((v) => v.i),
	);
	const reserved = new Set(
		shuffle(stock.filter((v) => !sold.has(v.i)))
			.slice(0, count(10))
			.map((v) => v.i),
	);
	const used = new Set(
		shuffle(stock)
			.slice(0, count(30))
			.map((v) => v.i),
	);
	const photoCounts = stock.slice().sort((a, b) => a.score - b.score);
	const aging = photoCounts.findIndex((v) => v.age > 90 && !sold.has(v.i));
	if (aging > 0 && count(15) > 0)
		[photoCounts[0], photoCounts[aging]] = [photoCounts[aging], photoCounts[0]];
	const photos = new Map(
		photoCounts.map(({ i }, rank) => {
			// Advance the original seed stream once per illustrated vehicle so existing VINs, branches and prices stay stable.
			if (rank >= count(15)) int(1, 3);
			return [i, rank < count(15) ? 0 : rank < count(50) ? 1 : 2] as const;
		}),
	);
	const pools = preferred.map((make) =>
		variants.flatMap(
			(v) =>
				Array(v.make === make ? 9 : v.reference < 1000000000 ? 3 : 1).fill(
					v,
				) as typeof variants,
		),
	);
	return stock.map(({ i, age }) => {
		const branch = rng.helpers.arrayElement([
			0, 0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 4, 5, 6, 6, 7,
		]);
		const status = sold.has(i)
			? ("sold" as const)
			: reserved.has(i)
				? ("reserved" as const)
				: ("in_stock" as const);
		const end = Date.parse(date) - (sold.has(i) ? int(0, 60) : 0) * day;
		const start = new Date(end - age * day);
		const condition = used.has(i) ? ("used" as const) : ("new" as const);
		const pool = pools[branch].filter(
			(v) =>
				v.trim.model_year <= start.getUTCFullYear() + 1 &&
				(used.has(i) || v.trim.model_year >= 2025),
		);
		const { trim, reference } = rng.helpers.arrayElement(pool);
		const year = Math.min(trim.model_year, start.getUTCFullYear());
		const mileage = used.has(i)
			? int(6000, 21000) * Math.max(1, start.getUTCFullYear() - year) +
				int(0, 5000)
			: int(3, 85);
		const original = money(
			(reference *
				(used.has(i)
					? Math.max(
							0.35,
							0.92 - (start.getUTCFullYear() - year) * 0.06 - mileage / 1500000,
						)
					: 1) *
				int(97, 103)) /
				100,
		);
		const price = money(
			(original * (age > 90 && int(1, 4) !== 1 ? int(86, 96) : 100)) / 100,
		);
		const cost = money((original * int(80, 92)) / 100);
		const serial = String(i + 1).padStart(6, "0");
		return {
			plannedPhotos: photos.get(i) ?? 0,
			vehicle: {
				id: id(100000 + i),
				dealership_id: branches[branch].id,
				trim_id: trim.id,
				stock_number: `VN${branch + 1}-${serial}`,
				vin: `RL${rng.string.fromCharacters("ABCDEFGHJKLMNPRSTUVWXYZ0123456789", 9)}${serial}`,
				registration: null,
				stocked_on: start.toISOString().slice(0, 10),
				status,
				sold_at: sold.has(i) ? new Date(end + 3 * 3600000) : null,
				condition,
				manufacture_year: year,
				mileage_km: mileage,
				exterior_color: rng.helpers.arrayElement(colors),
				interior_color: rng.helpers.arrayElement(["Đen", "Kem", "Nâu"]),
				original_asking_price: original,
				asking_price: price,
				acquisition_cost: cost,
			},
		};
	});
}
