import sources from "../../assets/sources.json";
import { models, variants } from "../seed/generate";
export const logos = sources.filter((a) => !a.model);
const photos = sources.filter((a) => a.model);
export function selectPhotos(trimId: string, color: string) {
	const variant = variants.find((v) => v.trim.id === trimId);
	if (!variant) throw Error("Unknown Trim");
	const { make, trim } = variant;
	const model = models.find((m) => m.id === trim.model_id)?.name;
	function priority(asset: (typeof photos)[number]) {
		if (asset.make === make && asset.model === model)
			return asset.color === color ? 0 : 1;
		if (asset.make === make && asset.body === trim.body_type) return 2;
		if (asset.body === trim.body_type) return 3;
		return 4;
	}
	return photos
		.slice()
		.sort((a, b) => priority(a) - priority(b))
		.slice(0, 2);
}
