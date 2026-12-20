// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { InventoryDashboard } from "./InventoryDashboard";

const memberships = [
	{ id: "a", name: "District 7" },
	{ id: "b", name: "Can Tho" },
];
const page = {
	summary: { total: 32, aging: 12, missingPhotos: 7 },
	catalog: [{ makeId: "t", make: "Toyota", modelId: "c", model: "Camry" }],
	vehicles: [
		{
			id: "1",
			stockNumber: "Q7",
			make: "Toyota",
			model: "Camry",
			status: "reserved",
			daysInStock: 94,
			aging: { reason: "In stock 94 days" },
			missingPhotos: { reason: "No listing photos" },
			mileageKm: null,
			photoIds: [],
		},
	],
	hasNextPage: true,
};
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});
function setup(
	read: (params: URLSearchParams) => Response | Promise<Response>,
	locations = memberships,
) {
	const user = userEvent.setup();
	vi.stubGlobal("fetch", async (path: string) =>
		path.endsWith("/dealerships")
			? Response.json(locations)
			: read(new URL(path, "http://localhost").searchParams),
	);
	render(<InventoryDashboard />);
	return user;
}
it("offers only memberships and clears old rows on switch", async () => {
	const user = setup((p) =>
		Response.json(
			p.get("dealershipId") === "a"
				? page
				: { ...page, summary: { total: 0 }, vehicles: [] },
		),
	);
	expect(screen.getByText(/Loading dealerships/)).toBeTruthy();
	await screen.findByText("Q7");
	expect(screen.getByText("32")).toBeTruthy();
	expect(screen.getByText(/In stock 94 days/)).toBeTruthy();
	expect(screen.getByText(/No listing photos/)).toBeTruthy();
	const select = screen.getByLabelText("Dealership");
	expect(
		Array.from((select as HTMLSelectElement).options, (o) => o.text),
	).toEqual(["District 7", "Can Tho"]);
	await user.selectOptions(select, "b");
	await screen.findByText(/No vehicles at/);
	expect(screen.queryByText("Q7")).toBeNull();
});
it("keeps search, status, catalog and both signals across pages and resets", async () => {
	let last = {};
	const user = setup((p) => {
		last = Object.fromEntries(p);
		return Response.json({
			...page,
			hasNextPage: p.get("page") === "1",
			vehicles: p.get("search") === "X" ? [] : page.vehicles,
		});
	});
	await screen.findByText("Q7");
	await user.type(screen.getByRole("searchbox"), "Q");
	await user.clear(screen.getByRole("searchbox"));
	await user.type(screen.getByRole("searchbox"), "X");
	await screen.findByText(/No matching/);
	await user.clear(screen.getByRole("searchbox"));
	await user.type(screen.getByRole("searchbox"), "Q");
	await user.selectOptions(screen.getByLabelText("Stock status"), "reserved");
	await user.selectOptions(screen.getByLabelText("Make"), "t");
	await user.selectOptions(screen.getByLabelText("Model"), "c");
	await user.click(screen.getByLabelText(/Aging only/));
	await user.click(screen.getByLabelText(/Missing photos only/));
	await user.click(screen.getByText("Next"));
	expect(last).toEqual({
		dealershipId: "a",
		page: "2",
		status: "reserved",
		makeId: "t",
		modelId: "c",
		agingOnly: "true",
		missingPhotosOnly: "true",
		search: "Q",
	});
	await user.click(screen.getByText("Previous"));
	expect(last).toMatchObject({ page: "1", search: "Q" });
	await user.click(screen.getByText("Reset filters"));
	await screen.findByText("Q7");
	expect(last).toEqual({ dealershipId: "a", page: "1" });
});
it("explains empty membership", async () => {
	setup(() => Response.error(), []);
	await screen.findByText(/No dealership access/);
	expect(screen.queryByRole("combobox")).toBeNull();
});
it.each([
	[401, /session expired/],
	[403, /no longer available/],
] as const)("hides inventory after %i", async (status, message) => {
	const user = setup((p) =>
		p.has("status") ? new Response(null, { status }) : Response.json(page),
	);
	await screen.findByText("Q7");
	await user.selectOptions(screen.getByLabelText("Stock status"), "sold");
	await screen.findByText(message);
	expect(screen.queryByText("Q7")).toBeNull();
	expect(screen.queryByText("32")).toBeNull();
});
it("shows loading and retries unavailable inventory", async () => {
	let failed = false;
	let resolve!: (value: Response) => void;
	const pending = new Promise<Response>((done) => {
		resolve = done;
	});
	const user = setup(() => (failed ? Response.json(page) : pending));
	await screen.findByText(/Loading inventory/);
	failed = true;
	resolve(new Response(null, { status: 503 }));
	await screen.findByRole("alert");
	await user.click(screen.getByText("Retry"));
	await screen.findByText("Q7");
});
