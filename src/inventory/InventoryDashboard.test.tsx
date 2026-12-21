// @vitest-environment jsdom
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { InventoryDashboard } from "./InventoryDashboard";

// jsdom does not implement the native dialog methods.
HTMLDialogElement.prototype.showModal = function () {
	this.open = true;
};
HTMLDialogElement.prototype.close = function () {
	this.open = false;
};
const memberships = [
	{ id: "a", name: "District 7" },
	{ id: "b", name: "Can Tho" },
];
const page = {
	summary: { total: 32, aging: 12, missingPhotos: 7 },
	catalog: [
		{ makeId: "t", make: "Toyota", modelId: "c", model: "Camry" },
		{ makeId: "h", make: "Honda", modelId: "v", model: "Civic" },
	],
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
	vi.useRealTimers();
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
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	}));
	const user = setup((p) =>
		Response.json(
			p.get("dealershipId") === "a"
				? page
				: { ...page, summary: { total: 0 }, vehicles: [] },
		),
	);
	expect(screen.getByText(/Loading dealerships/)).toBeTruthy();
	await screen.findByText("Q7");
	expect(screen.getByRole("heading", { name: "Toyota Camry Q7" })).toBeTruthy();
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
	await screen.findByText("Q7");
	await user.click(screen.getByText("Next"));
	await screen.findByText("Q7");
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
	await screen.findByText("Q7");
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

it("coalesces typed search and clears model and page on make changes", async () => {
	const searches: string[] = [];
	const user = setup((p) => {
		searches.push(p.toString());
		return Response.json(page);
	});
	await screen.findByText("Q7");
	vi.useFakeTimers();
	const input = screen.getByRole("searchbox");
	for (const value of ["C", "Ca", "Camry"])
		fireEvent.change(input, { target: { value } });
	await act(() => vi.advanceTimersByTimeAsync(179));
	expect(screen.getByText("Q7")).toBeTruthy();
	expect(searches).toHaveLength(1);
	await act(() => vi.advanceTimersByTimeAsync(1));
	vi.useRealTimers();
	await screen.findByText("Q7");
	expect(searches).toHaveLength(2);
	await user.selectOptions(screen.getByLabelText("Model"), "c");
	await screen.findByText("Q7");
	await user.click(screen.getByText("Next"));
	await screen.findByText("Page 2");
	await user.selectOptions(screen.getByLabelText("Make"), "h");
	await screen.findByText("Q7");
	expect(Object.fromEntries(new URLSearchParams(searches.at(-1)))).toEqual({
		dealershipId: "a",
		search: "Camry",
		makeId: "h",
		page: "1",
	});
});
it("retries a failed membership read", async () => {
	const user = userEvent.setup();
	vi.stubGlobal(
		"fetch",
		vi
			.fn()
			.mockRejectedValueOnce(Error())
			.mockResolvedValueOnce(Response.json(memberships))
			.mockResolvedValueOnce(Response.json(page)),
	);
	render(<InventoryDashboard />);
	await user.click(await screen.findByText("Retry"));
	await screen.findByText("Q7");
});
it("shows listing details and latest attribution", async () => {
	setup(() =>
		Response.json({
			...page,
			vehicles: [
				{
					...page.vehicles[0],
					year: 2024,
					trim: "LE",
					askingPrice: "500000000",
					mileageKm: 123,
					photoIds: ["p"],
					missingPhotos: null,
					latestProposedAction: { status: "in_progress", managerName: "Linh" },
				},
			],
		}),
	);
	await screen.findByText("2024 Toyota Camry LE");
	expect(screen.getByText(/123 km/)).toBeTruthy();
	expect(screen.getByText(/500.*000.*000/)).toBeTruthy();
	expect(screen.getByText(/Photos .*1/)).toBeTruthy();
	expect(screen.getByText(/In progress .*Linh/)).toBeTruthy();
});

it("presents vehicle identity and signals under desktop table headers", async () => {
	vi.stubGlobal("matchMedia", () => ({
		matches: true,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	}));
	setup(() => Response.json(page));
	await screen.findByRole("table", { name: "Vehicles" });
	expect(
		screen.getByRole("columnheader", { name: "Signals & photos" }),
	).toBeTruthy();
	expect(
		screen.getByRole("rowheader", { name: "Toyota Camry Q7" }),
	).toBeTruthy();
	expect(screen.getByRole("cell", { name: /In stock 94 days/ })).toBeTruthy();
});
it("opens scoped history from a card and retries a failed read", async () => {
	let attempts = 0;
	const user = setup((p) => {
		if (!p.has("vehicleId")) return Response.json(page);
		expect(Object.fromEntries(p)).toEqual({
			dealershipId: "a",
			vehicleId: "1",
		});
		return ++attempts === 1
			? new Response(null, { status: 500 })
			: Response.json([]);
	});
	await user.click(
		await screen.findByRole("button", { name: "Review actions for Q7" }),
	);
	await user.click(await screen.findByText("Retry"));
	await screen.findByText("No proposed actions yet.");
	await user.click(screen.getByText("Close"));
	expect(screen.queryByRole("dialog")).toBeNull();
});
it("validates, preserves a failed draft and appends attributed history", async () => {
	const user = userEvent.setup();
	const prior = {
		id: "old",
		managerName: "Minh",
		createdAt: "2026-01-01T00:00:00Z",
		status: "proposed",
		note: "Check price",
	};
	const writes: unknown[] = [];
	vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
		if (path.endsWith("dealerships")) return Response.json(memberships);
		if (path.includes("inventory?")) return Response.json(page);
		if (!init.method) return Response.json([prior]);
		writes.push(JSON.parse(String(init.body)));
		return writes.length === 1
			? new Response(null, { status: 500 })
			: Response.json({
					...prior,
					id: "new",
					managerName: "Linh",
					status: "completed",
					note: "Checked",
				});
	});
	render(<InventoryDashboard />);
	await user.click(await screen.findByText("Review actions"));
	await screen.findByText("Check price");
	const submit = screen.getByText("Record proposal");
	const note = screen.getByLabelText(/Manager note/);
	await user.type(note, " ");
	await user.click(submit);
	await screen.findByRole("combobox", {
		name: "Action status",
		description: "Choose an action status.",
	});
	expect(note.getAttribute("aria-invalid")).toBe("false");
	expect(note.hasAttribute("aria-describedby")).toBe(false);
	await user.selectOptions(screen.getByLabelText("Action status"), "completed");
	await user.click(submit);
	await screen.findByRole("textbox", {
		name: /Manager note/,
		description: /Enter a note/,
	});
	expect(writes).toHaveLength(0);
	await user.type(note, "Checked");
	await user.click(submit);
	await screen.findByText(/Could not save the proposal. Check action history/);
	expect((note as HTMLTextAreaElement).value).toBe(" Checked");
	await user.click(submit);
	await screen.findByText("Proposal recorded.");
	expect(screen.queryByRole("alert")).toBeNull();
	expect(
		screen.getByLabelText("Action status").getAttribute("aria-invalid"),
	).toBe("false");
	expect(writes[1]).toEqual({
		vehicleId: "1",
		dealershipId: "a",
		status: "completed",
		note: "Checked",
	});
	expect(screen.getByText("Latest").closest("li")?.textContent).toContain(
		"Checked",
	);
	expect(
		screen.getByText("Check price").closest("li")?.querySelector("time")
			?.dateTime,
	).toBe(prior.createdAt);
	await user.click(screen.getByText("Close"));
	await screen.findByText(/Completed .*Linh/);
});

it.each([
	[401, "Session expired"],
	[403, "no longer have access"],
	[404, "Vehicle no longer available"],
	[0, "Save unconfirmed"],
] as const)("omits an optional note and explains save failure %i", async (code, message) => {
	const user = userEvent.setup();
	let body: unknown;
	vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
		if (path.endsWith("dealerships")) return Response.json(memberships);
		if (path.includes("inventory?")) return Response.json(page);
		if (!init.method) return Response.json([]);
		body = JSON.parse(String(init.body));
		if (!code) throw new TypeError("Offline");
		return new Response(null, { status: code });
	});
	render(<InventoryDashboard />);
	await user.click(await screen.findByText("Review actions"));
	await user.selectOptions(
		await screen.findByLabelText("Action status"),
		"proposed",
	);
	await user.click(screen.getByText("Record proposal"));
	expect((await screen.findByRole("alert")).textContent).toContain(message);
	expect(body).toEqual({
		dealershipId: "a",
		vehicleId: "1",
		status: "proposed",
	});
	expect(Boolean(screen.queryByText("Refresh access"))).toBe(
		code === 401 || code === 403,
	);
});

it("explains a missing vehicle when opening history", async () => {
	const user = setup((params) =>
		params.has("vehicleId")
			? new Response(null, { status: 404 })
			: Response.json(page),
	);
	await user.click(await screen.findByText("Review actions"));
	expect((await screen.findByRole("alert")).textContent).toContain(
		"Vehicle no longer available",
	);
	expect(screen.queryByText("Record proposal")).toBeNull();
});

it("submits once, prevents cancellation during save and reopens after native close", async () => {
	const user = userEvent.setup();
	let finish!: (value: Response) => void;
	const pending = new Promise<Response>((resolve) => {
		finish = resolve;
	});
	const post = vi.fn(() => pending);
	vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
		if (path.endsWith("dealerships")) return Response.json(memberships);
		if (path.includes("inventory?")) return Response.json(page);
		return init.method ? post() : Response.json([]);
	});
	render(<InventoryDashboard />);
	const open = await screen.findByText("Review actions");
	await user.click(open);
	await user.selectOptions(
		await screen.findByLabelText("Action status"),
		"completed",
	);
	const dialog = screen.getByRole("dialog") as HTMLDialogElement;
	const form = screen.getByText("Record proposal").closest("form");
	if (!form) throw Error("Missing action form");
	act(() => {
		fireEvent.submit(form);
		fireEvent.submit(form);
	});
	expect(post).toHaveBeenCalledTimes(1);
	expect(fireEvent(dialog, new Event("cancel", { cancelable: true }))).toBe(
		false,
	);
	expect(dialog.open).toBe(true);
	finish(
		Response.json({
			id: "new",
			status: "completed",
			managerName: "Linh",
			createdAt: "2026-01-01T00:00:00Z",
			note: null,
		}),
	);
	await screen.findByText("Proposal recorded.");
	dialog.close();
	fireEvent(dialog, new Event("close"));
	expect(dialog.isConnected).toBe(false);
	await user.click(open);
	await screen.findByRole("dialog");
});

it("loads thumbnails, switches full images and recovers from missing files", async () => {
	const user = setup((params) =>
		Response.json(
			params.has("vehicleId")
				? []
				: {
						...page,
						vehicles: [
							{
								...page.vehicles[0],
								photoIds: ["p1", "p2"],
								missingPhotos: null,
							},
						],
					},
		),
	);
	const open = await screen.findByText("Review actions");
	const thumb = screen.getByRole("presentation");
	expect(thumb.getAttribute("src")).toContain("photoId=p1&variant=thumbnail");
	fireEvent.error(thumb);
	expect(screen.getByText("Unavailable", { selector: "span" })).toBeTruthy();
	await user.click(open);
	await user.click(screen.getByRole("button", { name: "Photo 2" }));
	expect(screen.getByRole("img").getAttribute("src")).toContain(
		"photoId=p2&variant=full",
	);
});
