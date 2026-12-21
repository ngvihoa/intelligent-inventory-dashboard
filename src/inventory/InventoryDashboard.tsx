import type { InferRouterOutputs } from "@orpc/server";
import {
	Building2,
	CarFront,
	Clock3,
	ImageOff,
	RotateCcw,
	Search,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { router } from "../server/api/router.server";
import { Failure, useRead } from "./Read";
import { VehicleList } from "./VehicleList";

type Responses = InferRouterOutputs<typeof router>;
export type Inventory = Responses["inventory"];

export function InventoryDashboard() {
	const { data, error, retry } =
		useRead<Responses["dealerships"]>("dealerships");
	const [selected, select] = useState("");
	if (error) return <Failure error={error} retry={retry} />;
	if (!data) return <output>Loading dealerships…</output>;
	if (!data.length)
		return (
			<output>
				No dealership access. Contact your Dealer Group administrator.
			</output>
		);
	const dealershipId = selected || data[0].id;
	return (
		<section className="mt-5 space-y-5 tabular-nums">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h2 className="text-2xl font-bold tracking-tight">Vehicle inventory</h2>
				<label className="branch">
					<Building2 size={18} />
					<span className="sr-only">Dealership</span>
					<select
						className="field"
						value={dealershipId}
						onChange={(e) => select(e.target.value)}
					>
						{data.map((d) => (
							<option key={d.id} value={d.id}>
								{d.name}
							</option>
						))}
					</select>
				</label>
			</div>
			<Review key={dealershipId} dealershipId={dealershipId} />
		</section>
	);
}

const initial = {
	search: "",
	status: "",
	makeId: "",
	modelId: "",
	agingOnly: false,
	missingPhotosOnly: false,
};
function Review({ dealershipId }: { dealershipId: string }) {
	const [filters, setFilters] = useState(initial);
	const [page, setPage] = useState(1);
	const [draft, setDraft] = useState("");
	const pending = draft !== filters.search;
	useEffect(() => {
		if (!pending) return;
		const timer = setTimeout(() => {
			setFilters((current) => ({ ...current, search: draft }));
			setPage(1);
		}, 180);
		return () => clearTimeout(timer);
	}, [draft, pending]);
	function change(values: Partial<typeof initial>) {
		const search = values.search ?? draft;
		setDraft(search);
		setFilters({ ...filters, ...values, search });
		setPage(1);
	}
	const params = new URLSearchParams({ dealershipId, page: String(page) });
	for (const [key, value] of Object.entries(filters)) {
		if (value && String(value).trim()) params.set(key, String(value).trim());
	}
	const { data, error, retry } = useRead<Inventory>(`inventory?${params}`);
	const [previous, remember] =
		useState<Pick<Inventory, "summary" | "catalog">>();
	useEffect(() => {
		if (data) remember({ summary: data.summary, catalog: data.catalog });
	}, [data]);
	if (error === 401 || error === 403)
		return <Failure error={error} retry={retry} />;
	const overview = data ?? previous;
	if (!overview)
		return error ? (
			<Failure error={error} retry={retry} />
		) : (
			<output>Loading inventory…</output>
		);
	const { summary, catalog } = overview;
	const makes = new Map(catalog.map((c) => [c.makeId, c.make]));
	return (
		<>
			<dl aria-label="Dealership totals" className="totals">
				{(
					[
						["Total vehicles", summary.total, CarFront],
						["Aging vehicles", summary.aging, Clock3],
						["Missing photos", summary.missingPhotos, ImageOff],
					] as const
				).map(([title, count, Icon]) => (
					<div key={title}>
						<dt>
							<Icon size={21} />
							{title}
						</dt>

						<dd className="text-2xl font-bold">{count}</dd>
					</div>
				))}
			</dl>
			{summary.total === 0 ? (
				<output>No vehicles at this dealership.</output>
			) : (
				<div className="inventory-panel">
					<fieldset className="grid gap-3 text-sm font-medium sm:grid-cols-2 lg:grid-cols-5">
						<legend className="sr-only">Inventory filters</legend>
						<label className="lg:col-span-2">
							Search inventory
							<div className="relative">
								<Search
									className="absolute left-3 top-3 text-muted"
									size={17}
								/>
								<input
									className="field search"
									type="search"
									placeholder="Stock number, make, model or trim"
									maxLength={100}
									value={draft}
									onChange={(e) => setDraft(e.target.value)}
								/>{" "}
							</div>
						</label>
						<label>
							Stock status
							<select
								className="field"
								value={filters.status}
								onChange={(e) => change({ status: e.target.value })}
							>
								<option value="">All statuses</option>
								<option value="in_stock">In stock</option>
								<option value="reserved">Reserved</option>
								<option value="sold">Sold</option>
							</select>
						</label>
						<label>
							Make
							<select
								className="field"
								value={filters.makeId}
								onChange={(e) =>
									change({ makeId: e.target.value, modelId: "" })
								}
							>
								<option value="">All makes</option>
								{Array.from(makes, ([id, name]) => (
									<option key={id} value={id}>
										{name}
									</option>
								))}
							</select>
						</label>
						<label>
							Model
							<select
								className="field"
								value={filters.modelId}
								onChange={(e) => change({ modelId: e.target.value })}
							>
								<option value="">All models</option>
								{catalog
									.filter((c) => !filters.makeId || filters.makeId === c.makeId)
									.map((c) => (
										<option key={c.modelId} value={c.modelId}>
											{filters.makeId ? c.model : `${c.make} ${c.model}`}
										</option>
									))}
							</select>
						</label>
						<div className="col-span-full flex flex-wrap items-center gap-x-6 gap-y-3">
							<label>
								<input
									type="checkbox"
									checked={filters.agingOnly}
									onChange={(e) => change({ agingOnly: e.target.checked })}
								/>{" "}
								Aging only (over 90 days)
							</label>
							<label>
								<input
									type="checkbox"
									checked={filters.missingPhotosOnly}
									onChange={(e) =>
										change({ missingPhotosOnly: e.target.checked })
									}
								/>{" "}
								Missing photos only
							</label>
							<button
								type="button"
								className="ml-auto flex items-center gap-1.5 text-primary hover:underline"
								onClick={() => change(initial)}
							>
								<RotateCcw size={14} />
								Reset filters
							</button>
						</div>
					</fieldset>
					{error ? (
						<Failure error={error} retry={retry} />
					) : !data ? (
						<output>Loading inventory…</output>
					) : data.vehicles.length ? (
						<VehicleList
							pending={pending}
							dealershipId={dealershipId}
							vehicles={data.vehicles}
						/>
					) : (
						<output>No matching vehicles. Try changing your filters.</output>
					)}
					<nav
						aria-label="Inventory pages"
						className="flex items-center justify-between gap-2"
					>
						<button
							className="page-button"
							type="button"
							aria-disabled={pending || page === 1}
							onClick={() => !pending && page > 1 && setPage(page - 1)}
						>
							Previous
						</button>
						<output>Page {page}</output>
						<button
							className="page-button"
							type="button"
							aria-disabled={pending || !data?.hasNextPage}
							onClick={() => !pending && data?.hasNextPage && setPage(page + 1)}
						>
							Next
						</button>
					</nav>
				</div>
			)}
		</>
	);
}
