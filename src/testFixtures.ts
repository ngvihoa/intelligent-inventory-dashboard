import { db, sql } from "@inventory/database";

const id = (suffix: number) => `00000000-0000-4000-8000-0000000000${suffix}`;
export const browserVehicleIds = Array.from(
	{ length: 26 },
	(_, i) => `00000000-0000-4000-8000-0000000005${String(i).padStart(2, "0")}`,
);

// Only recover records owned by these suites. Ordinary seeding must preserve revocation.
export async function recoverFixtures({ resetAuth = false } = {}) {
	if (
		process.env.DATABASE_URL !==
		"postgres://inventory:inventory@127.0.0.1:55433/inventory_test"
	)
		throw Error("Use local inventory_test only");
	await db.transaction().execute(async (trx) => {
		const database = await sql<{
			name: string;
		}>`select current_database() as name`.execute(trx);
		if (database.rows[0]?.name !== "inventory_test")
			throw Error("Unexpected test database");
		if (resetAuth)
			await sql`truncate auth_sessions, auth_verifications, otp_sends`.execute(
				trx,
			);
		// ALTER holds the table lock until commit. Rollback also restores the trigger.
		await sql`alter table proposed_actions disable trigger immutable_actions`.execute(
			trx,
		);
		await trx
			.deleteFrom("proposed_actions")
			.where((eb) =>
				eb.or([
					eb("id", "in", [89, 90, 91, 92, 93].map(id)),
					eb("vehicle_id", "in", [id(88), ...browserVehicleIds]),
				]),
			)
			.execute();
		await sql`alter table proposed_actions enable trigger immutable_actions`.execute(
			trx,
		);
		await trx
			.deleteFrom("vehicles")
			.where("id", "in", [id(81), id(82), id(88), ...browserVehicleIds])
			.execute();
		await trx
			.updateTable("dealership_memberships")
			.set({ revoked_at: null })
			.where("manager_id", "=", id(22))
			.where("dealership_id", "=", id(12))
			.where("revoked_at", "is not", null)
			.execute();
	});
}
