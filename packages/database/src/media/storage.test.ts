import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { expect, it } from "vitest";
import { generate } from "../seed/generate";
import { publish } from "./prepare";
import { localStorage, thumbnail } from "./storage";

it("publishes bounded original/thumbnail pairs and rejects path traversal", async () => {
	const root = await mkdtemp(join(tmpdir(), "inventory-media-"));
	try {
		const store = localStorage(root);
		for (const path of [
			"../.env",
			"makes/../x.webp",
			"vehicles/a.webp",
			"C:\\file",
			"makes/%2e%2e.webp",
		])
			await expect(store.view(path)).rejects.toThrow("Invalid asset key");
		const data = generate({ size: 10, date: "2026-12-20" });
		const records = await publish(store, data);
		expect(records).toHaveLength(13);
		const key = records[0].object_key;
		const before = await stat(join(root, key));
		for (const r of records) {
			const original = await store.view(r.object_key),
				small = await store.view(thumbnail(r.object_key));
			if (!("bytes" in original && "bytes" in small))
				throw Error("Expected local files");
			const a = await sharp(original.bytes).metadata(),
				b = await sharp(small.bytes).metadata();
			expect(original.bytes.length).toBe(r.byte_size);
			expect(b.width).toBeLessThanOrEqual(Math.min(480, a.width));
			expect(b.height).toBeLessThanOrEqual(Math.min(320, a.height));
			expect(Math.abs(b.width / b.height - a.width / a.height)).toBeLessThan(
				0.025,
			);
		}
		await publish(store, data);
		expect((await stat(join(root, key))).mtimeMs).toEqual(before.mtimeMs);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
}, 20000);
it("accepts an aliased root but blocks linked subdirectories", async () => {
	const { mkdir, symlink } = await import("node:fs/promises");
	const root = await mkdtemp(join(tmpdir(), "media-links-"));
	try {
		const real = join(root, "real");
		await mkdir(real);
		const alias = join(root, "alias");
		await symlink(real, alias, "junction");
		const store = localStorage(alias);
		await store.put("makes/test.webp", Buffer.from("test"));
		await symlink(root, join(real, "vehicles"), "junction");
		await expect(
			store.view("vehicles/00000000-0000-4000-8000-000000000001-1.webp"),
		).rejects.toThrow("Unsafe media directory");
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
