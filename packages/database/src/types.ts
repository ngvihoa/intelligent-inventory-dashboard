import type { ColumnType, Generated } from "kysely";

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
	name: string;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface VehiclesTable {
	id: Generated<string>;
	dealership_id: string;
	trim_id: string | null;
	stock_number: string;
	vin: string | null;
	registration: string | null;
	stocked_on: ColumnType<string, string, string>;
	status: string;
	created_at: Timestamp;
	updated_at: Timestamp;
}

export interface VehiclePhotosTable {
	id: Generated<string>;
	vehicle_id: string;
	object_key: string;
	sort_order: number;
	content_type: string | null;
	byte_size: number | null;
	created_at: Timestamp;
}

export interface Database {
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
