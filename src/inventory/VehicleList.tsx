import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Inventory } from "./InventoryDashboard";

function cn(...values: ClassValue[]) {
	return twMerge(clsx(values));
}
export function VehicleList({ vehicles }: { vehicles: Inventory["vehicles"] }) {
	return (
		<table
			aria-label="Vehicles"
			className="block w-full text-left text-sm lg:table"
		>
			<thead className="sr-only lg:not-sr-only lg:table-header-group">
				<tr>
					{[
						"Vehicle",
						"Stock status",
						"Days in stock",
						"Asking price",
						"Signals & photos",
						"Latest proposed action",
					].map((h) => (
						<th key={h} scope="col" className="p-3 text-muted">
							{h}
						</th>
					))}
				</tr>
			</thead>
			<tbody className="block space-y-3 lg:table-row-group">
				{vehicles.map((v) => (
					<tr
						key={v.id}
						className={cn(
							"grid gap-2 rounded-lg border bg-surface p-4 align-top lg:table-row",
							v.aging && "border-l-4 border-l-warning",
						)}
					>
						<th scope="row" className="lg:p-3">
							{[v.year, v.make, v.model, v.trim].filter(Boolean).join(" ") ||
								"Vehicle"}
							<span className="block font-normal text-muted">
								{v.stockNumber}
								{v.mileageKm !== null &&
									` · ${v.mileageKm.toLocaleString()} km`}
							</span>
						</th>
						<td className="capitalize lg:p-3">
							{v.status.replaceAll("_", " ")}
						</td>
						<td className="lg:p-3">
							<span className="lg:hidden">Days in stock · </span>
							{v.daysInStock ?? "Unknown"}
						</td>
						<td className="lg:p-3">
							<span className="lg:hidden">Asking price · </span>
							{v.askingPrice
								? `${BigInt(v.askingPrice).toLocaleString()} ₫`
								: "Unavailable"}
						</td>
						<td className="space-y-1 lg:p-3">
							{v.aging && (
								<p className="w-fit rounded bg-warning-soft px-2 py-1 font-semibold text-warning-ink">
									Aging · {v.aging.reason}
								</p>
							)}
							<p className="text-muted">
								{v.missingPhotos ? (
									<>
										<span aria-hidden="true">▧ </span>
										{v.missingPhotos.reason}
									</>
								) : (
									`Photos · ${v.photoIds.length}`
								)}
							</p>
						</td>
						<td className="lg:p-3">
							<span className="lg:hidden">Latest proposed action · </span>
							{v.latestProposedAction
								? `${v.latestProposedAction.status.replaceAll("_", " ")} · ${v.latestProposedAction.managerName}`
								: "None"}
						</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}
