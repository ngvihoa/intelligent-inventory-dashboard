import { defineConfig } from "vitest/config";
export default defineConfig({
	test: {
		environment: "node",
		// Integration files reset sessions and fixtures in the same test database.
		fileParallelism: false,
	},
});
