import { sql, type Kysely } from "kysely";
import type { Database } from "../types";

export async function up(db: Kysely<Database>): Promise<void> {
	await db.schema
		.createTable("auth_users")
		.addColumn("id", "uuid", (col) => col.primaryKey())
		.addColumn("name", "varchar(200)", (col) => col.notNull())
		.addColumn("email", "varchar(320)", (col) => col.notNull().unique())
		.addColumn("email_verified", "boolean", (col) =>
			col.notNull().defaultTo(false),
		)
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addColumn("updated_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.execute();

	await db.schema
		.createTable("dealer_groups")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("name", "varchar(200)", (col) => col.notNull())
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addColumn("updated_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.execute();

	await db.schema
		.createTable("dealerships")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("dealer_group_id", "uuid", (col) =>
			col.notNull().references("dealer_groups.id").onDelete("restrict"),
		)
		.addColumn("name", "varchar(200)", (col) => col.notNull())
		.addColumn("timezone", "varchar(80)", (col) => col.notNull())
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addColumn("updated_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.execute();

	await db.schema
		.createTable("dealership_memberships")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("manager_id", "uuid", (col) =>
			col.notNull().references("auth_users.id").onDelete("restrict"),
		)
		.addColumn("dealership_id", "uuid", (col) =>
			col.notNull().references("dealerships.id").onDelete("restrict"),
		)
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addUniqueConstraint("dealership_memberships_manager_dealership_unique", [
			"manager_id",
			"dealership_id",
		])
		.execute();

	await db.schema
		.createTable("makes")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("name", "varchar(120)", (col) => col.notNull().unique())
		.addColumn("logo_object_key", "varchar(500)")
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addColumn("updated_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.execute();

	await db.schema
		.createTable("models")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("make_id", "uuid", (col) =>
			col.notNull().references("makes.id").onDelete("restrict"),
		)
		.addColumn("name", "varchar(120)", (col) => col.notNull())
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addColumn("updated_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addUniqueConstraint("models_make_name_unique", ["make_id", "name"])
		.execute();

	await db.schema
		.createTable("trims")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("model_id", "uuid", (col) =>
			col.notNull().references("models.id").onDelete("restrict"),
		)
		.addColumn("name", "varchar(120)", (col) => col.notNull())
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addColumn("updated_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addUniqueConstraint("trims_model_name_unique", ["model_id", "name"])
		.execute();

	await db.schema
		.createTable("vehicles")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("dealership_id", "uuid", (col) =>
			col.notNull().references("dealerships.id").onDelete("restrict"),
		)
		.addColumn("trim_id", "uuid", (col) =>
			col.references("trims.id").onDelete("restrict"),
		)
		.addColumn("stock_number", "varchar(80)", (col) => col.notNull())
		.addColumn("vin", "varchar(17)")
		.addColumn("registration", "varchar(32)")
		.addColumn("stocked_on", "date", (col) => col.notNull())
		.addColumn("status", "varchar(24)", (col) =>
			col.notNull().defaultTo("in_stock"),
		)
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addColumn("updated_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.addUniqueConstraint("vehicles_dealership_stock_number_unique", [
			"dealership_id",
			"stock_number",
		])
		.execute();

	await db.schema
		.createTable("vehicle_photos")
		.addColumn("id", "uuid", (col) =>
			col.primaryKey().defaultTo(sql`gen_random_uuid()`),
		)
		.addColumn("vehicle_id", "uuid", (col) =>
			col.notNull().references("vehicles.id").onDelete("restrict"),
		)
		.addColumn("object_key", "varchar(500)", (col) => col.notNull().unique())
		.addColumn("sort_order", "integer", (col) => col.notNull())
		.addColumn("content_type", "varchar(100)")
		.addColumn("byte_size", "bigint")
		.addColumn("created_at", "timestamptz", (col) =>
			col.notNull().defaultTo(sql`now()`),
		)
		.execute();

	await db.schema
		.createIndex("vehicle_photos_vehicle_sort_idx")
		.on("vehicle_photos")
		.columns(["vehicle_id", "sort_order"])
		.execute();
}

export async function down(db: Kysely<Database>): Promise<void> {
	await db.schema.dropIndex("vehicle_photos_vehicle_sort_idx").execute();
	await db.schema.dropTable("vehicle_photos").execute();
	await db.schema.dropTable("vehicles").execute();
	await db.schema.dropTable("trims").execute();
	await db.schema.dropTable("models").execute();
	await db.schema.dropTable("makes").execute();
	await db.schema.dropTable("dealership_memberships").execute();
	await db.schema.dropTable("dealerships").execute();
	await db.schema.dropTable("dealer_groups").execute();
	await db.schema.dropTable("auth_users").execute();
}
