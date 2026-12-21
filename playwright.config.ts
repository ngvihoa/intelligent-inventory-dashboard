import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3195";
if (
	process.env.DATABASE_URL !==
	"postgres://inventory:inventory@127.0.0.1:55433/inventory_test"
)
	throw Error("Use local inventory_test only");
export default defineConfig({
	testDir: "./e2e",
	workers: 1,
	use: { actionTimeout: 5000, baseURL, browserName: "chromium" },
	webServer: {
		command: "pnpm start",
		url: baseURL,
		env: {
			HOST: "127.0.0.1",
			PORT: "3195",
			BETTER_AUTH_URL: baseURL,
			SMTP_HOST: "127.0.0.1",
			SMTP_PORT: "1026",
		},
	},
});
