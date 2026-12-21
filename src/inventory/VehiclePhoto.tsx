import { ImageOff } from "lucide-react";
import { useState } from "react";
import type { Inventory } from "./InventoryDashboard";

type Props = {
	vehicle: Inventory["vehicles"][number];
	dealershipId: string;
	large?: boolean;
};
export function VehiclePhoto({ vehicle, dealershipId, large = false }: Props) {
	const [index, pick] = useState(0);
	const [failed, setFailed] = useState<string>();
	const photoId = vehicle.photoIds[index];
	const src = photoId
		? `/api/v1/vehicle-photo?${new URLSearchParams({ dealershipId, vehicleId: vehicle.id, photoId, variant: large ? "full" : "thumbnail" })}`
		: null;
	return (
		<span className={large ? "gallery" : "vehicle-thumb"}>
			{src && failed !== src ? (
				<img
					key={src}
					src={src}
					alt={
						large ? `${vehicle.make} ${vehicle.model}, photo ${index + 1}` : ""
					}
					loading={large ? "eager" : "lazy"}
					onError={() => setFailed(src)}
				/>
			) : (
				<span className="photo-empty" aria-hidden="true">
					<ImageOff size={18} />
					{src ? "Unavailable" : "No photo"}
				</span>
			)}
			{large && vehicle.photoIds.length > 1 && (
				<span className="photo-picker">
					{vehicle.photoIds.map((id, i) => (
						<button
							type="button"
							key={id}
							aria-pressed={index === i}
							onClick={() => pick(i)}
						>
							Photo {i + 1}
						</button>
					))}
				</span>
			)}
		</span>
	);
}
