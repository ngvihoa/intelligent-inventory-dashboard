import { readFile } from "node:fs/promises";
import sharp from "sharp";
import type { generate } from "../seed/generate";
import { logos, selectPhotos } from "./select";
import { type Storage, thumbnail } from "./storage";

const prepared = new Map<string, Promise<Buffer>>();
function image(file: string, small = false) {
	const cacheKey = file + (small ? ":thumb" : "");
	let result = prepared.get(cacheKey);
	if (!result) {
		result = readFile(new URL(`../../assets/${file}`, import.meta.url)).then(
			async (bytes) => {
				if (!small) return bytes;
				return sharp(bytes)
					.resize(480, 320, { fit: "inside", withoutEnlargement: true })
					.webp({ quality: 80 })
					.toBuffer();
			},
		);
		prepared.set(cacheKey, result);
	}
	return result;
}
export function photoPlan(rows: ReturnType<typeof generate>) {
	return rows.flatMap(({ vehicle: v, plannedPhotos }) =>
		selectPhotos(v.trim_id, v.exterior_color)
			.slice(0, plannedPhotos)
			.map(({ file }, index) => ({
				file,
				vehicle_id: v.id,
				sort_order: index,
				object_key: `vehicles/${v.id}-${index + 1}.webp`,
			})),
	);
}
export async function publish(
	storage: Storage,
	rows: ReturnType<typeof generate>,
) {
	const records = photoPlan(rows);
	const jobs = logos.map(
		(a) => async () => storage.put(`makes/${a.file}`, await image(a.file)),
	);
	for (const { file, object_key: key } of records) {
		jobs.push(async () => {
			await storage.put(key, await image(file));
			await storage.put(thumbnail(key), await image(file, true));
		});
	}
	// Drain in-flight writes before releasing the seed lock on failure.
	for (let i = 0; i < jobs.length; i += 12) {
		const batch = await Promise.allSettled(
			jobs.slice(i, i + 12).map((job) => job()),
		);
		for (const result of batch)
			if (result.status === "rejected") throw result.reason;
	}
	return Promise.all(
		records.map(async ({ file, ...photo }) => ({
			...photo,
			content_type: "image/webp",
			byte_size: (await image(file)).length,
		})),
	);
}
