import { db } from "./index";
import { writeFixtures } from "./seed/fixtures";
import { localUrl, writeSeed } from "./seed/writer";

try {
	const profile =
		process.argv[2] ??
		(process.env.DATABASE_URL === `${localUrl}inventory_test`
			? "test"
			: "local");
	if (profile !== "test" && profile !== "local")
		throw Error("Unknown seed profile");
	await writeSeed(
		profile === "test" ? "inventory_test" : "inventory",
		writeFixtures,
	);
	console.info("Seeded three inventory fixtures.");
} finally {
	await db.destroy();
}
