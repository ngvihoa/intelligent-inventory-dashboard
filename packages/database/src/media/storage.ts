import { createHash, randomUUID } from "node:crypto";
import {
	lstat,
	mkdir,
	readFile,
	realpath,
	rename,
	rm,
	writeFile,
} from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

export interface Storage {
	put(key: string, bytes: Buffer): Promise<void>;
	remove(key: string): Promise<void>;
	view(key: string): Promise<{ bytes: Buffer } | { url: string }>;
}
export function checkKey(key: string) {
	if (
		!/^(?:vehicles\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}-[12](?:-thumb)?|makes\/[a-z0-9-]+)\.webp$/.test(
			key,
		)
	)
		throw Error("Invalid asset key");
	return key;
}
export function thumbnail(key: string) {
	return checkKey(key.replace(/\.webp$/, "-thumb.webp"));
}
export function digest(bytes: Buffer) {
	return createHash("sha256").update(bytes).digest("hex");
}
export function localStorage(
	root = join(homedir(), ".keyloop", "inventory-demo"),
): Storage {
	async function pathFor(key: string) {
		checkKey(key);
		await mkdir(root, { recursive: true });
		const path = resolve(await realpath(root), key);
		await mkdir(dirname(path)).catch((e) => {
			if (e.code !== "EEXIST") throw e;
		});
		if (
			!(await lstat(dirname(path))).isDirectory() ||
			(await realpath(dirname(path))) !== dirname(path)
		)
			throw Error("Unsafe media directory");
		const stat = await lstat(path).catch((e) => {
			if (e.code !== "ENOENT") throw e;
		});
		if (stat && !stat.isFile()) throw Error("Not a regular media file");
		return path;
	}
	return {
		async put(key, bytes) {
			const path = await pathFor(key);
			const current = await readFile(path).catch((e) => {
				if (e.code !== "ENOENT") throw e;
			});
			const hash = digest(bytes);
			if (current && digest(current) === hash) return;
			const tmp = `${path}.${randomUUID()}`;
			try {
				await writeFile(tmp, bytes, { flag: "wx" });
				if (digest(await readFile(tmp)) !== hash)
					throw Error("Media verification failed");
				await rename(tmp, path);
			} finally {
				await rm(tmp, { force: true });
			}
		},
		async remove(key) {
			await rm(await pathFor(key), { force: true });
		},
		async view(key) {
			return { bytes: await readFile(await pathFor(key)) };
		},
	};
}
