import { fakerVI as faker } from "@faker-js/faker";
import type { SeedWriter } from "./writer";
export function id(n: number) {
	return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}
const groups = ["Mekong Mobility Group", "Horizon Auto Group"].map(
	(name, i) => ({ id: id(i + 1), name }),
);
const locations = [
	["District 7", "168 Nguyễn Văn Linh, TP Hồ Chí Minh"],
	["Can Tho", "52 Đường 30 Tháng 4, TP Cần Thơ"],
	["Thủ Đức", "97 Võ Nguyên Giáp, TP Hồ Chí Minh"],
	["Bình Dương", "218 Đại lộ Bình Dương, TP Hồ Chí Minh"],
	["Hà Nội", "155 Cầu Giấy, TP Hà Nội"],
	["Hải Phòng", "63 Lê Hồng Phong, TP Hải Phòng"],
	["Đà Nẵng", "84 Nguyễn Văn Linh, TP Đà Nẵng"],
	["Nha Trang", "102 Đường 23 Tháng 10, Khánh Hòa"],
];
export const branches = locations.map(([area, address], i) => ({
	id: id(11 + i),
	dealer_group_id: groups[i < 4 ? 0 : 1].id,
	name: `${i < 4 ? "Mekong Mobility" : "Horizon Auto"} ${area}`,
	address,
	phone: `+84 000 000 00${i + 1}`,
	email: `branch${i + 1}@example.test`,
	timezone: "Asia/Ho_Chi_Minh",
}));
const assignments = [
	[0, 1],
	[1],
	[0],
	[2],
	[3],
	[0, 1, 2, 3],
	[4],
	[5],
	[6],
	[7],
	[4, 5],
	[4, 5, 6, 7],
];
export async function provision(trx: SeedWriter) {
	faker.seed(2001);
	const managers = assignments.map((_, i) => ({
		id: id(21 + i),
		name: ["Linh Nguyen", "Minh Tran"][i] ?? faker.person.fullName(),
		email: `${["linh.nguyen", "minh.tran"][i] ?? `manager${i + 1}`}@example.test`,
		email_verified: true,
	}));
	await trx
		.insertInto("dealer_groups")
		.values(groups)
		.onConflict((o) => o.column("id").doNothing())
		.execute();
	await trx
		.insertInto("dealerships")
		.values(branches)
		.onConflict((o) => o.column("id").doNothing())
		.execute();
	await trx
		.insertInto("auth_users")
		.values(managers)
		.onConflict((o) => o.column("id").doNothing())
		.execute();
	await trx
		.selectFrom("auth_users")
		.select(["id", "email"])
		.where(
			"id",
			"in",
			managers.map((m) => m.id),
		)
		.forShare()
		.execute()
		.then((existing) => {
			if (
				existing.some(
					(row) =>
						!managers.some((m) => m.id === row.id && m.email === row.email),
				)
			)
				throw Error("Manager ID belongs to a different account");
		});
	const existingBranches = await trx
		.selectFrom("dealerships")
		.select(["id", "dealer_group_id", "name"])
		.where(
			"id",
			"in",
			branches.map((b) => b.id),
		)
		.forShare()
		.execute();
	if (
		existingBranches.some(
			(row) =>
				!branches.some(
					(b) =>
						b.id === row.id &&
						b.dealer_group_id === row.dealer_group_id &&
						b.name === row.name,
				),
		)
	)
		throw Error("Unexpected dealership identity");
	await trx
		.insertInto("dealership_memberships")
		.values(
			assignments.flatMap((list, i) =>
				list.map((j) => ({
					id: id(1000 + i * 10 + j),
					manager_id: managers[i].id,
					dealership_id: branches[j].id,
				})),
			),
		)
		.onConflict((o) => o.columns(["manager_id", "dealership_id"]).doNothing())
		.execute();
}
