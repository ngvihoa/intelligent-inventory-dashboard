import { type Kysely, sql } from "kysely";
import type { Database } from "../types";

export async function up(db: Kysely<Database>) {
	await sql`
alter table auth_users add column image text;
create table auth_sessions (
 id text primary key,
 "userId" uuid not null references auth_users(id) on delete cascade,
 token text not null unique,
 "expiresAt" timestamptz not null,
 "createdAt" timestamptz not null,
 "updatedAt" timestamptz not null,
 "ipAddress" text,
 "userAgent" text
);
create index auth_sessions_manager on auth_sessions ("userId");
create table auth_verifications (
 id text primary key,
 identifier text not null unique,
 value text not null,
 "expiresAt" timestamptz not null,
 "createdAt" timestamptz not null,
 "updatedAt" timestamptz not null
);
create table otp_sends (
 email_hash text primary key,
 started_at timestamptz not null default now(),
 sends integer not null default 1
);
`.execute(db);
}

export async function down(db: Kysely<Database>) {
	await sql`drop table otp_sends, auth_verifications, auth_sessions;
alter table auth_users drop column image;`.execute(db);
}
