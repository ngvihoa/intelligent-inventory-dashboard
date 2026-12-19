import { parseArgs } from "node:util";
import { db } from "./index";
import { writeFixtures } from "./seed/fixtures";
import { localUrl, writeSeed } from "./seed/writer";

try {
	const [
		profile = process.env.DATABASE_URL === `${localUrl}inventory_test`
			? "test"
			: "local",
		...args
	] = process.argv.slice(2);
	if (profile === "demo") {
		const {
			values: { reset, ...options },
		} = parseArgs({
			args,
			options: {
				size: { type: "string" },
				date: { type: "string" },
				seed: { type: "string" },
				reset: { type: "boolean" },
			},
		});
		const { seedDemo } = await import("./seed/demo");
		const count = await seedDemo("inventory_demo", options, reset);
		console.info(`Seeded ${count} demo vehicles.`);
	} else {
		if ((profile !== "test" && profile !== "local") || args.length)
			throw Error("Unknown seed profile or options");
		await writeSeed(
			profile === "test" ? "inventory_test" : "inventory",
			writeFixtures,
		);
		console.info("Seeded three inventory fixtures.");
	}
} finally {
	await db.destroy();
}
