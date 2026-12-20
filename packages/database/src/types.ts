import type { ColumnType, Generated } from "kysely";
import type { bodies, drives, fuels, transmissions } from "./seed/catalog";

type PgBigInt = ColumnType<
	string | null,
	string | number | null,
	string | number | null
>;

type Timestamp = ColumnType<Date, Date | string | undefined, Date | string>;

export interface AuthUsersTable {
	id: string;
	name: string;
	email: string;
	email_verified: Generated<boolean>;
	image: string | null;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface DealerGroupsTable {
	id: Generated<string>;
	name: string;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface DealershipsTable {
	id: Generated<string>;
	dealer_group_id: string;
	name: string;
	timezone: string;
	address: string | null;
	phone: string | null;
	email: string | null;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface DealershipMembershipsTable {
	revoked_at: Date | null;
	id: Generated<string>;
	manager_id: string;
	dealership_id: string;
	created_at: Timestamp;
}

export interface MakesTable {
	id: Generated<string>;
	name: string;
	logo_object_key: string | null;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface ModelsTable {
	id: Generated<string>;
	make_id: string;
	name: string;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface TrimsTable {
	id: Generated<string>;
	model_id: string;
	model_year: number | null;
	fuel_type: (typeof fuels)[number] | null;
	transmission: (typeof transmissions)[number] | null;
	drivetrain: (typeof drives)[number] | null;
	body_type: (typeof bodies)[number] | null;
	seat_count: number | null;
	engine_displacement_cc: number | null;
	battery_capacity_kwh: ColumnType<string | null, number | null, number | null>;
	name: string;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface VehiclesTable {
	demo_seeded: Generated<boolean>;
	id: Generated<string>;
	dealership_id: string;
	trim_id: string | null;
	stock_number: string;
	vin: string | null;
	registration: string | null;
	stocked_on: ColumnType<string, string, string>;
	status: "in_stock" | "reserved" | "sold";
	condition: "new" | "used" | null;
	manufacture_year: number | null;
	mileage_km: number | null;
	exterior_color: string | null;
	interior_color: string | null;
	asking_price: PgBigInt;
	original_asking_price: PgBigInt;
	acquisition_cost: PgBigInt;
	sold_at: Date | null;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface VehiclePhotosTable {
	id: Generated<string>;
	vehicle_id: string;
	object_key: string;
	sort_order: number;
	content_type: string | null;
	byte_size: PgBigInt;
	created_at: Timestamp;
}

export interface Database {
	proposed_actions: {
		id: Generated<string>;
		vehicle_id: string;
		dealership_id: string;
		manager_id: string;
		status: "proposed" | "in_progress" | "completed" | "dismissed";
		note: string | null;
		created_at: Timestamp;
	};
	auth_users: AuthUsersTable;
	otp_sends: {
		email_hash: string;
		started_at: Timestamp;
		sends: Generated<number>;
	};
	dealer_groups: DealerGroupsTable;
	dealerships: DealershipsTable;
	dealership_memberships: DealershipMembershipsTable;
	makes: MakesTable;
	models: ModelsTable;
	trims: TrimsTable;
	vehicles: VehiclesTable;
	vehicle_photos: VehiclePhotosTable;
}
