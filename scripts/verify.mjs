import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { join } from "node:path";

const output = process.env.QA_LOG_DIR;
if (output) mkdirSync(output, { recursive: true });
const env = {
	...process.env,
	BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
	BETTER_AUTH_URL: "http://localhost:3000",
	SMTP_HOST: "127.0.0.1",
	SMTP_PORT: "1026",
	MEDIA_STORAGE: "local",
};
function run(command) {
	console.log(`\n> ${command}`);
	const fd = output
		? openSync(join(output, `${command.replaceAll(/[^\w-]/g, "_")}.log`), "w")
		: undefined;
	const result = spawnSync(command, {
		env,
		shell: true,
		stdio: fd === undefined ? "inherit" : ["ignore", fd, fd],
	});
	if (fd !== undefined) closeSync(fd);
	if (result.error || result.status !== 0)
		throw Error(`Failed: ${command}`, { cause: result.error });
}
const compose = "docker compose -p inventory-qa -f compose.test.yml";
const base = "postgres://inventory:inventory@127.0.0.1:55433/";
try {
	run(`${compose} up -d --force-recreate --wait --wait-timeout 90`);
	env.DATABASE_URL = `${base}inventory_demo_test`;
	run("pnpm db:migrate");
	run("pnpm test:seed");
	env.DATABASE_URL = `${base}inventory_test`;
	run("pnpm db:setup");
	for (const script of [
		"test:auth",
		"test:inventory",
		"test:actions",
		"test:api",
		"typecheck",
		"lint",
		"format:check",
		"check",
		"build",
		"test:browser",
	])
		run(`pnpm ${script}`);
} catch (error) {
	// Report the primary failure even if Compose teardown also fails.
	console.error(error);
	process.exitCode = 1;
} finally {
	run(`${compose} down`);
}
