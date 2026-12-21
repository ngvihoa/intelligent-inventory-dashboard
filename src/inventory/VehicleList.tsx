import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "../cn";
import { ActionForm } from "./ActionForm";
import type { Inventory } from "./InventoryDashboard";
import { Failure, useRead } from "./Read";
import { VehiclePhoto } from "./VehiclePhoto";

function fields(v: Inventory["vehicles"][number]) {
	return {
		"Stock status": (
			<span className={`stock-state ${v.status}`}>
				{
					{
						in_stock: "In stock",
						reserved: "Reserved",
						sold: "Sold",
					}[v.status]
				}
			</span>
		),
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
					{v.missingPhotos
						? v.missingPhotos.reason
						: `Photos · ${v.photoIds.length}`}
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
type Vehicle = Inventory["vehicles"][number];
export type Action = NonNullable<Vehicle["latestProposedAction"]>;
function title(v: Vehicle) {
	return (
		[v.year, v.make, v.model, v.trim].filter(Boolean).join(" ") || "Vehicle"
	);
}
export function VehicleList({
	vehicles,
	pending,
	dealershipId,
}: {
	vehicles: Vehicle[];
	pending: boolean;
	dealershipId: string;
}) {
	const [updates, update] = useState<Record<string, Action>>({});
	const [selected, select] = useState<Vehicle>();

	const desktop = useSyncExternalStore(
		subscribe,
		() => window.matchMedia?.(wide).matches ?? false,
		() => false,
	);
	const rows = vehicles.map((v) => ({
		id: v.id,
		style: cn("vehicle-row", v.aging && "aging-row"),
		photo: v.photoIds.length ? (
			<button
				type="button"
				className="shrink-0 rounded-lg hover:ring-2 hover:ring-primary"
				disabled={pending}
				aria-label={`View photos for ${v.stockNumber}`}
				onClick={() => select(v)}
			>
				<VehiclePhoto vehicle={v} dealershipId={dealershipId} />
			</button>
		) : (
			<VehiclePhoto vehicle={v} dealershipId={dealershipId} />
		),
		identity: (
			<>
				{title(v)}{" "}
				<span className="block font-normal text-muted">
					{v.stockNumber}
					{v.mileageKm !== null && ` · ${v.mileageKm.toLocaleString()} km`}
				</span>
			</>
		),
		trigger: (
			<button
				type="button"
				className="review-button"
				aria-label={`Review actions for ${v.stockNumber}`}
				disabled={pending}
				onClick={() => select(v)}
			>
				Review actions
			</button>
		),
		cells: Object.entries(
			fields({
				...v,
				latestProposedAction: updates[v.id] ?? v.latestProposedAction,
			}),
		),
	}));
	return (
		<>
			{!desktop ? (
				<ul aria-label="Vehicles" className="space-y-3 text-sm">
					{rows.map(({ id, style, cells, identity, trigger, photo }) => (
						<li key={id} className={cn(style, "rounded-lg p-4")}>
							<div className="vehicle-name">
								{photo}
								<h3 className="font-semibold">{identity}</h3>
							</div>
							<dl>
								{cells.map(([title, value]) => (
									<div key={title} className="mt-2">
										<dt className="text-xs text-muted">{title}</dt>
										<dd>{value}</dd>
									</div>
								))}
							</dl>
							{trigger}
						</li>
					))}
				</ul>
			) : (
				<div className="table-wrap">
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
								<th scope="col" className="p-3 text-muted">
									Actions
								</th>
							</tr>
						</thead>
						<tbody>
							{rows.map(({ id, style, cells, identity, trigger, photo }) => (
								<tr key={id} className={style}>
									<th scope="row" className="p-3">
										<div className="vehicle-name">
											{photo}
											<span>{identity}</span>
										</div>
									</th>
									{cells.map(([title, value]) => (
										<td key={title} className="p-3">
											{value}
										</td>
									))}
									<td className="px-3 py-1">{trigger}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
			{selected && (
				<VehicleDetail
					key={selected.id}
					vehicle={selected}
					dealershipId={dealershipId}
					onSaved={(action) =>
						update((current) => ({ ...current, [selected.id]: action }))
					}
					close={() => select(undefined)}
				/>
			)}
		</>
	);
}
function VehicleDetail({
	vehicle,
	onSaved,
	dealershipId,
	close,
}: {
	vehicle: Vehicle;
	onSaved: (action: Action) => void;
	dealershipId: string;
	close: () => void;
}) {
	const [added, add] = useState<Action[]>([]);
	const [saving, setSaving] = useState(false);
	const ref = useRef<HTMLDialogElement>(null);
	useLayoutEffect(() => {
		const dialog = ref.current;
		dialog?.showModal();
		return () => dialog?.close();
	}, []);
	const scope = { dealershipId, vehicleId: vehicle.id };
	const { data, error, retry } = useRead<Action[]>(
		`proposed-actions?${new URLSearchParams(scope)}`,
	);
	const info = fields(vehicle);
	return (
		<dialog
			ref={ref}
			onClose={(event) => {
				if (!event.currentTarget.open) close();
			}}
			onCancel={(event) => {
				if (saving) event.preventDefault();
				else close();
			}}
			aria-labelledby="vehicle-title"
			className="m-auto max-h-[94dvh] w-[min(42rem,96vw)] max-w-none rounded-xl bg-surface text-sm text-foreground shadow-xl backdrop:bg-foreground/50"
		>
			<header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-surface px-4 py-3 sm:px-6">
				<div>
					<h2 id="vehicle-title" className="text-lg font-semibold">
						{title(vehicle)}
					</h2>
					<p className="text-muted">
						{vehicle.stockNumber} · {info["Stock status"]} ·{" "}
						{info["Asking price"]}
					</p>
				</div>
				<button
					type="button"
					className="page-button shrink-0"
					disabled={saving}
					onClick={close}
				>
					Close
				</button>
			</header>
			<div className="space-y-4 p-4 sm:p-6">
				{vehicle.photoIds.length > 0 && (
					<VehiclePhoto large vehicle={vehicle} dealershipId={dealershipId} />
				)}
				<div className="flex flex-wrap items-center justify-between gap-2">
					{info["Signals & photos"]}
					{!vehicle.aging && <p>Days in stock · {info["Days in stock"]}</p>}
					{vehicle.mileageKm != null && (
						<p>{vehicle.mileageKm.toLocaleString()} km</p>
					)}
				</div>
				{error === 404 ? (
					<p role="alert" className="text-destructive">
						Vehicle no longer available. Close this panel and refresh inventory.
					</p>
				) : error ? (
					<Failure error={error} retry={retry} />
				) : !data ? (
					<output>Loading action history…</output>
				) : (
					<>
						<ActionForm
							scope={scope}
							saving={saving}
							setSaving={setSaving}
							onSaved={(action) => {
								add((current) => [action, ...current]);
								onSaved(action);
							}}
						/>
						<History actions={[...added, ...data]} />
					</>
				)}
			</div>
		</dialog>
	);
}
function History({ actions }: { actions: Action[] }) {
	return (
		<section aria-label="Action history">
			<h3 className="font-semibold">Action history</h3>
			{!actions.length ? (
				<p>No proposed actions yet.</p>
			) : (
				<ol className="divide-y">
					{actions.map((action, i) => (
						<li key={action.id} className="py-3">
							<p className="font-semibold">
								{i === 0 && (
									<span className="mr-2 rounded bg-primary px-2 py-0.5 text-xs text-primary-foreground">
										Latest
									</span>
								)}
								{action.status[0].toUpperCase() +
									action.status.slice(1).replaceAll("_", " ")}
							</p>
							{action.note && (
								<p className="whitespace-pre-wrap">{action.note}</p>
							)}
							<p className="mt-1 text-xs text-muted">
								{action.managerName} ·{" "}
								<time dateTime={action.createdAt}>
									{new Date(action.createdAt).toLocaleString(undefined, {
										dateStyle: "medium",
										timeStyle: "medium",
									})}
								</time>
							</p>
						</li>
					))}
				</ol>
			)}
		</section>
	);
}
