import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const config = defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [
		{
			name: "inventory-photo-dev-route",
			enforce: "pre",
			configureServer(server) {
				// Nitro treats image destinations as static files before TanStack's API catch-all.
				server.middlewares.use((req, _res, next) => {
					if (
						req.method === "GET" &&
						req.url?.split("?")[0] === "/api/v1/vehicle-photo" &&
						req.headers["sec-fetch-dest"] === "image"
					)
						req.headers["sec-fetch-dest"] = "empty";
					next();
				});
			},
		},
		devtools(),
		nitro({ rollupConfig: { external: [/^@sentry\//] } }),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
	],
});

export default config;
