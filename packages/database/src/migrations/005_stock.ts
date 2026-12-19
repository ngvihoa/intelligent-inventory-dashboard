import { type Kysely, sql } from "kysely";
import type { Database } from "../types";
export async function up(db: Kysely<Database>) {
	await sql`
alter table trims drop constraint trims_model_name_unique,
 add model_year smallint check (model_year >= 1886),
 add fuel_type varchar(24) check (fuel_type in ('petrol','diesel','hybrid','plug_in_hybrid','electric')),
 add transmission varchar(24) check (transmission in ('manual','automatic','cvt','dct','single_speed')),
 add body_type varchar(24) check (body_type in ('sedan','hatchback','suv','crossover','mpv','pickup','coupe','convertible','wagon','van')),
 add drivetrain varchar(8) check (drivetrain in ('fwd','rwd','awd','4wd')),
 add engine_displacement_cc integer check(engine_displacement_cc > 0),
 add battery_capacity_kwh numeric(6,2) check(battery_capacity_kwh > 0),
 add seat_count smallint check(seat_count > 0),
 add constraint trim_year_unique unique nulls not distinct (model_id,name,model_year);
alter table vehicles
 add manufacture_year smallint check(manufacture_year >= 1886),
 add condition varchar(16) check(condition in ('new','used')),
 add mileage_km integer check(mileage_km >= 0),
 add exterior_color varchar(50), add interior_color varchar(50),
 add asking_price bigint check(asking_price >= 0),
 add original_asking_price bigint check(original_asking_price >= 0),
 add acquisition_cost bigint check(acquisition_cost >= 0),
 add sold_at timestamptz,
 add constraint stock_status check(status in ('in_stock','reserved','sold')),
 add constraint sale_time check((status='sold')=(sold_at is not null)) not valid;
`.execute(db);
}
export async function down(db: Kysely<Database>) {
	await sql`
alter table vehicles drop constraint sale_time, drop constraint stock_status,
 drop manufacture_year, drop condition, drop mileage_km, drop exterior_color, drop interior_color,
 drop asking_price, drop original_asking_price, drop acquisition_cost, drop sold_at;
alter table trims drop constraint trim_year_unique,
 add constraint trims_model_name_unique unique(model_id,name),
 drop model_year, drop fuel_type, drop transmission, drop body_type, drop drivetrain,
 drop engine_displacement_cc, drop battery_capacity_kwh, drop seat_count;
`.execute(db);
}
