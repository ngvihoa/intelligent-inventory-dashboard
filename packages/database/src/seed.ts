import { db } from "./index";

const ids = {
	group: "00000000-0000-4000-8000-000000000001",
	dealershipOne: "00000000-0000-4000-8000-000000000011",
	dealershipTwo: "00000000-0000-4000-8000-000000000012",
	managerOne: "00000000-0000-4000-8000-000000000021",
	managerTwo: "00000000-0000-4000-8000-000000000022",
	makeToyota: "00000000-0000-4000-8000-000000000031",
	makeHonda: "00000000-0000-4000-8000-000000000032",
	modelCamry: "00000000-0000-4000-8000-000000000041",
	modelCorolla: "00000000-0000-4000-8000-000000000042",
	modelCivic: "00000000-0000-4000-8000-000000000043",
	trimCamry: "00000000-0000-4000-8000-000000000051",
	trimCorolla: "00000000-0000-4000-8000-000000000052",
	trimCivic: "00000000-0000-4000-8000-000000000053",
};

const vehicles = [
	{
		id: "00000000-0000-4000-8000-000000000061",
		dealership_id: ids.dealershipOne,
		trim_id: ids.trimCamry,
		stock_number: "Q7-1001",
		vin: "JTNB11HK0J3000001",
		registration: "51A-100.01",
		stocked_on: "2026-09-01",
		status: "in_stock",
	},
	{
		id: "00000000-0000-4000-8000-000000000062",
		dealership_id: ids.dealershipOne,
		trim_id: ids.trimCorolla,
		stock_number: "Q7-1002",
		vin: "JTDBR32E720000002",
		registration: "51A-100.02",
		stocked_on: "2026-12-01",
		status: "in_stock",
	},
	{
		id: "00000000-0000-4000-8000-000000000063",
		dealership_id: ids.dealershipTwo,
		trim_id: ids.trimCivic,
		stock_number: "CT-2001",
		vin: "JHMFC1F35JX000003",
		registration: "65A-200.01",
		stocked_on: "2026-08-15",
		status: "in_stock",
	},
];
const demoVehicleIds = {
	camry: "00000000-0000-4000-8000-000000000061",
	civic: "00000000-0000-4000-8000-000000000063",
};

await db.transaction().execute(async (trx) => {
	await trx
		.insertInto("auth_users")
		.values([
			{
				id: ids.managerOne,
				name: "Linh Nguyen",
				email: "linh.nguyen@example.test",
				email_verified: true,
			},
			{
				id: ids.managerTwo,
				name: "Minh Tran",
				email: "minh.tran@example.test",
				email_verified: true,
			},
		])
		.onConflict((oc) =>
			oc.column("id").doUpdateSet((eb) => ({
				name: eb.ref("excluded.name"),
				email: eb.ref("excluded.email"),
				email_verified: true,
			})),
		)
		.execute();

	await trx
		.insertInto("dealer_groups")
		.values({ id: ids.group, name: "Mekong Mobility Group" })
		.onConflict((oc) =>
			oc.column("id").doUpdateSet({ name: "Mekong Mobility Group" }),
		)
		.execute();
	await trx
		.insertInto("dealerships")
		.values([
			{
				id: ids.dealershipOne,
				dealer_group_id: ids.group,
				name: "Mekong Mobility District 7",
				timezone: "Asia/Ho_Chi_Minh",
			},
			{
				id: ids.dealershipTwo,
				dealer_group_id: ids.group,
				name: "Mekong Mobility Can Tho",
				timezone: "Asia/Ho_Chi_Minh",
			},
		])
		.onConflict((oc) =>
			oc.column("id").doUpdateSet((eb) => ({
				name: eb.ref("excluded.name"),
				timezone: eb.ref("excluded.timezone"),
			})),
		)
		.execute();

	await trx
		.insertInto("dealership_memberships")
		.values([
			{ manager_id: ids.managerOne, dealership_id: ids.dealershipOne },
			{ manager_id: ids.managerOne, dealership_id: ids.dealershipTwo },
			{ manager_id: ids.managerTwo, dealership_id: ids.dealershipTwo },
		])
		.onConflict((oc) => oc.columns(["manager_id", "dealership_id"]).doNothing())
		.execute();

	await trx
		.insertInto("makes")
		.values([
			{ id: ids.makeToyota, name: "Toyota", logo_object_key: null },
			{ id: ids.makeHonda, name: "Honda", logo_object_key: null },
		])
		.onConflict((oc) =>
			oc.column("id").doUpdateSet((eb) => ({ name: eb.ref("excluded.name") })),
		)
		.execute();
	await trx
		.insertInto("models")
		.values([
			{ id: ids.modelCamry, make_id: ids.makeToyota, name: "Camry" },
			{ id: ids.modelCorolla, make_id: ids.makeToyota, name: "Corolla" },
			{ id: ids.modelCivic, make_id: ids.makeHonda, name: "Civic" },
		])
		.onConflict((oc) =>
			oc.column("id").doUpdateSet((eb) => ({ name: eb.ref("excluded.name") })),
		)
		.execute();
	await trx
		.insertInto("trims")
		.values([
			{ id: ids.trimCamry, model_id: ids.modelCamry, name: "2.5Q" },
			{ id: ids.trimCorolla, model_id: ids.modelCorolla, name: "1.8V" },
			{ id: ids.trimCivic, model_id: ids.modelCivic, name: "RS" },
		])
		.onConflict((oc) =>
			oc.column("id").doUpdateSet((eb) => ({ name: eb.ref("excluded.name") })),
		)
		.execute();

	await trx
		.insertInto("vehicles")
		.values(vehicles)
		.onConflict((oc) =>
			oc.column("id").doUpdateSet((eb) => ({
				stock_number: eb.ref("excluded.stock_number"),
				stocked_on: eb.ref("excluded.stocked_on"),
				status: eb.ref("excluded.status"),
			})),
		)
		.execute();
	await trx
		.insertInto("vehicle_photos")
		.values([
			{
				vehicle_id: demoVehicleIds.camry,
				object_key: "demo/vehicles/q7-1001/1.jpg",
				sort_order: 0,
				content_type: "image/jpeg",
				byte_size: 1_250_000,
			},
			{
				vehicle_id: demoVehicleIds.camry,
				object_key: "demo/vehicles/q7-1001/2.jpg",
				sort_order: 1,
				content_type: "image/jpeg",
				byte_size: 1_180_000,
			},
			{
				vehicle_id: demoVehicleIds.civic,
				object_key: "demo/vehicles/ct-2001/1.jpg",
				sort_order: 0,
				content_type: "image/jpeg",
				byte_size: 1_340_000,
			},
		])
		.onConflict((oc) =>
			oc
				.column("object_key")
				.doUpdateSet((eb) => ({ sort_order: eb.ref("excluded.sort_order") })),
		)
		.execute();
});

console.info("Seeded deterministic demo inventory.");
await db.destroy();
