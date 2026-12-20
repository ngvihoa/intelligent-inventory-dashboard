import { type Kysely, sql } from "kysely";
import type { Database } from "../types";

export async function up(db: Kysely<Database>) {
	await sql`
 alter table vehicles add constraint vehicles_id_dealership_unique unique(id, dealership_id);
 create table proposed_actions (
 id uuid primary key default gen_random_uuid(),
 dealership_id uuid not null,
 vehicle_id uuid not null,
 manager_id uuid not null,
 status text not null check (status in ('proposed','in_progress','completed','dismissed')),
 note text,
 created_at timestamptz not null default now(),
 foreign key (vehicle_id, dealership_id) references vehicles(id, dealership_id) on delete restrict,
 foreign key (manager_id, dealership_id) references dealership_memberships(manager_id, dealership_id) on delete restrict
 );
 create index proposed_actions_latest on proposed_actions(vehicle_id, created_at desc, id desc);
 `.execute(db);
}
export async function down(db: Kysely<Database>) {
	await sql`
 drop table proposed_actions;
 alter table vehicles drop constraint vehicles_id_dealership_unique;
 `.execute(db);
}
