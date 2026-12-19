import { type Kysely, sql } from "kysely";
import type { Database } from "../types";

export async function up(db: Kysely<Database>) {
	await sql`
create table auth_accounts (
 id text primary key,
 "userId" uuid not null references auth_users(id) on delete cascade,
 "providerId" text not null,
 "accountId" text not null,
 "accessToken" text,
 "refreshToken" text,
 "idToken" text,
 "accessTokenExpiresAt" timestamptz,
 "refreshTokenExpiresAt" timestamptz,
 scope text,
 password text,
 "createdAt" timestamptz not null,
 "updatedAt" timestamptz not null,
 unique ("providerId","accountId")
)`.execute(db);
}

export async function down(db: Kysely<Database>) {
	await sql`drop table auth_accounts;`.execute(db);
}
