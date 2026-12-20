import { useSyncExternalStore } from "react";
import { cn } from "../cn";
import type { Inventory } from "./InventoryDashboard";

function fields(v: Inventory["vehicles"][number]) {
	return {
		"Stock status": {
			in_stock: "In stock",
			reserved: "Reserved",
			sold: "Sold",
		}[v.status],
		"Days in stock": v.daysInStock ?? "Unknown",
		"Asking price": v.askingPrice
			? `${BigInt(v.askingPrice).toLocaleString()} ₫`
			: "Unavailable",
		"Signals & photos": (
			<div className="space-y-1">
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
			</div>
		),
		"Latest proposed action": v.latestProposedAction
			? `${v.latestProposedAction.status[0].toUpperCase() + v.latestProposedAction.status.slice(1).replaceAll("_", " ")} · ${v.latestProposedAction.managerName}`
			: "None",
	};
}
const wide = "(min-width: 64rem)";
function subscribe(update: () => void) {
	const media = window.matchMedia?.(wide);
	media?.addEventListener("change", update);
	return () => media?.removeEventListener("change", update);
}
export function VehicleList({ vehicles }: { vehicles: Inventory["vehicles"] }) {
	const desktop = useSyncExternalStore(
		subscribe,
		() => window.matchMedia?.(wide).matches ?? false,
		() => false,
	);
	const rows = vehicles.map((v) => ({
		id: v.id,
		style: cn("border bg-surface", v.aging && "border-l-4 border-l-warning"),
		identity: (
			<>
				{[v.year, v.make, v.model, v.trim].filter(Boolean).join(" ") ||
					"Vehicle"}{" "}
				<span className="block font-normal text-muted">
					{v.stockNumber}
					{v.mileageKm !== null && ` · ${v.mileageKm.toLocaleString()} km`}
				</span>
			</>
		),
		cells: Object.entries(fields(v)),
	}));
	if (!desktop)
		return (
			<ul aria-label="Vehicles" className="space-y-3 text-sm">
				{rows.map(({ id, style, cells, identity }) => (
					<li key={id} className={cn(style, "rounded-lg p-4")}>
						<h3 className="font-semibold">{identity}</h3>
						<dl>
							{cells.map(([title, value]) => (
								<div key={title} className="mt-2">
									<dt className="text-xs text-muted">{title}</dt>
									<dd>{value}</dd>
								</div>
							))}
						</dl>
					</li>
				))}
			</ul>
		);
	return (
		<div className="overflow-x-auto">
			<table aria-label="Vehicles" className="w-full text-left text-sm">
				<thead>
					<tr>
						<th scope="col" className="p-3 text-muted">
							Vehicle
						</th>
						{rows[0]?.cells.map(([title]) => (
							<th scope="col" className="p-3 text-muted" key={title}>
								{title}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map(({ id, style, cells, identity }) => (
						<tr key={id} className={cn(style, "align-top")}>
							<th scope="row" className="p-3">
								{identity}
							</th>
							{cells.map(([title, value]) => (
								<td key={title} className="p-3">
									{value}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
