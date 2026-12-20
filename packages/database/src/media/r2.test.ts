import { expect, it } from "vitest";
import { storageFromEnv } from "./r2";

it("requires explicit valid R2 settings and signs only approved keys", async () => {
	expect(() => storageFromEnv({ MEDIA_STORAGE: "r2" })).toThrow();
	expect(() => storageFromEnv({ MEDIA_STORAGE: "cloud" })).toThrow();
	const store = storageFromEnv({
		MEDIA_STORAGE: "r2",
		R2_ACCOUNT_ID: "a".repeat(32),
		R2_ACCESS_KEY_ID: "test",
		R2_SECRET_ACCESS_KEY: "test-only",
	});
	await expect(store.view("../assets")).rejects.toThrow("Invalid asset key");
	const result = await store.view("makes/toyota.webp");
	if (!("url" in result)) throw Error("Expected signed URL");
	const url = new URL(result.url);
	expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
	expect(url.searchParams.has("X-Amz-Signature")).toBe(true);
	expect(url.hostname).toContain("keyloop-inventory.");
});
