import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { expect, it } from "vitest";
import sources from "../../assets/sources.json";
import { makes, models, variants } from "../seed/generate";
import { logos, selectPhotos } from "./select";

it("covers every Make and selects distinct illustrations for every model", () => {
	expect(logos.map((a) => a.make).sort()).toEqual(
		makes.map((a) => a.name).sort(),
	);
	expect(new Set(sources.map((a) => a.source)).size).toBe(sources.length);
	for (const model of models) {
		const v = variants.find((t) => t.trim.model_id === model.id);
		if (!v) throw Error(model.name);
		const pair = selectPhotos(v.trim.id, "Trắng");
		expect(pair).toHaveLength(2);
		expect(pair[0].file).not.toBe(pair[1].file);
		const matches = sources.filter(
			(a) => a.make === v.make && a.model === model.name,
		);
		if (matches.length) expect(pair[0].model).toBe(model.name);
		for (const match of matches)
			if (match.color)
				expect(selectPhotos(v.trim.id, match.color)[0].color).toBe(match.color);
	}
});
it("decodes credited WebP assets without location metadata", async () => {
	for (const asset of sources) {
		expect(asset.author && asset.license && asset.terms).toBeTruthy();
		const info = await sharp(
			await readFile(new URL(`../../assets/${asset.file}`, import.meta.url)),
		).metadata();
		expect(info.format).toBe("webp");
		expect(info.exif).toBeUndefined();
		expect(info.width).toBeLessThanOrEqual(asset.model ? 1600 : 256);
		expect(info.height).toBeLessThanOrEqual(asset.model ? 1200 : 256);
	}
});
