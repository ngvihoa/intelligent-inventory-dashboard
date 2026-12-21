import { readFile } from "node:fs/promises";

// Inline the local assets so Vite does not intercept script and style requests.
async function renderDocs() {
	const [css, script] = await Promise.all(
		["swagger-ui.css", "swagger-ui-bundle.js"].map((file) =>
			readFile(`node_modules/swagger-ui-dist/${file}`, "utf8"),
		),
	);
	return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Inventory API · Swagger UI</title>
<style>${css}</style>
</head><body style="margin:0">
<nav style="padding:16px;background:#132744;font:15px system-ui">
<a style="color:white" href="/">← Dashboard</a>
<a style="color:white;margin-left:24px" href="/api/v1/openapi.json">OpenAPI JSON</a>
<span style="color:white;margin-left:24px">Sign in on the dashboard before trying requests.</span>
</nav>
<div id="swagger"></div>
<script>${script.replace(/<\/script/gi, "<\\/script")}
</script>
<script>SwaggerUIBundle({url:'/api/v1/openapi.json',dom_id:'#swagger',deepLinking:true,validatorUrl:null,withCredentials:true})</script>
</body></html>`;
}
let cached: Promise<string> | undefined;
export async function swagger(headers: Record<string, string>) {
	cached ??= renderDocs();
	return new Response(await cached, {
		headers: { ...headers, "content-type": "text/html; charset=utf-8" },
	});
}
