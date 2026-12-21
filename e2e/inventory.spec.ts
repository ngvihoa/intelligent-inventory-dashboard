import { db } from "@inventory/database";
import { expect, type Page, test } from "@playwright/test";
import { browserVehicleIds, recoverFixtures } from "../src/testFixtures";

const dealershipId = "00000000-0000-4000-8000-000000000011";
const fixtures = browserVehicleIds.map((id, i) => ({
	id,
	dealership_id: dealershipId,
	stock_number: `E2E-${i}`,
	status: "reserved" as const,
	stocked_on: "2025-09-01",
	trim_id: "00000000-0000-4000-8000-000000000051",
	manufacture_year: 2023,
	mileage_km: 24500,
	asking_price: "820000000",
}));
test.beforeEach(async () => {
	await recoverFixtures({ resetAuth: true });
});
test.afterEach(async () => {
	await recoverFixtures();
});
async function signIn(page: Page, email = "linh.nguyen@example.test") {
	const request = page.request;
	const mailpit = "http://127.0.0.1:8026/api/v1";
	async function latest(): Promise<string | undefined> {
		const inbox = await (
			await request.get(`${mailpit}/search?query=to:${email}`)
		).json();
		return inbox.messages[0]?.ID;
	}
	const before = await latest();
	await page.goto("/");
	await page.getByLabel("Work email").fill(email);
	await page.getByRole("button", { name: "Send code" }).click();
	await expect(page.getByLabel("Six-digit code")).toBeVisible();
	await expect
		.poll(async () => {
			const id = await latest();
			return Boolean(id && id !== before);
		})
		.toBe(true);
	const mail = await (
		await request.get(`${mailpit}/message/${await latest()}`)
	).json();
	await page.getByLabel("Six-digit code").fill(mail.Text.match(/\b\d{6}\b/)[0]);
	await page.getByRole("button", { name: "Sign in" }).click();
	await expect(page.getByText("CT-2001")).toBeVisible();
}
async function selectDistrict7(page: Page) {
	const dealership = page.getByRole("combobox", { name: "Dealership" });
	await dealership.press("End");
	await expect(dealership).toHaveValue(dealershipId);
	return dealership;
}
test("browse documented endpoints and protected photos, then switch Managers", async ({
	page,
}) => {
	for (const [path, expected] of [
		["/api/health", { status: "ok" }],
		["/api/ready", { status: "ready", database: "ok" }],
	] as const) {
		const response = await page.request.get(path);
		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual(expected);
	}
	await page.goto("/api/v1/docs");
	await expect(page.locator(".opblock")).toHaveCount(5);
	await signIn(page);
	await expect
		.poll(() =>
			page
				.locator(".vehicle-thumb img")
				.first()
				.evaluate((img) => (img as HTMLImageElement).naturalWidth),
		)
		.toBeGreaterThan(0);
	await page.getByRole("button", { name: "View photos for CT-2001" }).click();
	await expect
		.poll(() =>
			page
				.locator(".gallery img")
				.evaluate((img) => (img as HTMLImageElement).naturalWidth),
		)
		.toBeGreaterThan(0);
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	const dealership = await selectDistrict7(page);
	await page.getByRole("button", { name: "View photos for Q7-1001" }).click();
	const gallery = page.locator(".gallery img");
	await expect(gallery).toHaveAttribute("alt", /photo 1$/);
	await page.getByRole("button", { name: "Photo 2" }).click();
	await expect(gallery).toHaveAttribute("alt", /photo 2$/);
	await expect
		.poll(() =>
			gallery.evaluate((img) => (img as HTMLImageElement).naturalWidth),
		)
		.toBeGreaterThan(0);
	await page.keyboard.press("Escape");
	await page.getByRole("button", { name: "Sign out" }).click();
	await expect(page.getByLabel("Work email")).toBeVisible();
	await page.route("**/vehicle-photo?*variant=thumbnail", (route) =>
		route.abort(),
	);
	await signIn(page, "minh.tran@example.test");
	await expect(page.locator(".vehicle-thumb")).toHaveText("Unavailable");
	await expect(dealership.locator("option")).toHaveCount(1);
	const denied = await page.request.get(
		`/api/v1/inventory?dealershipId=${dealershipId}`,
	);
	expect(denied.status()).toBe(403);
});
test("filter, paginate and switch Dealerships by keyboard across layouts", async ({
	page,
}) => {
	await db.insertInto("vehicles").values(fixtures).execute();
	await signIn(page);
	const dealership = await selectDistrict7(page);
	await expect(
		page.getByRole("columnheader", { name: "Signals & photos" }),
	).toBeVisible();
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.getByRole("searchbox").fill("E2E-");
	await page.getByLabel(/Aging only/).press("Space");
	await expect(page.getByText(/Aging · In stock \d+ days/)).toHaveCount(25);
	await page.getByRole("button", { name: "Next" }).press("Enter");
	await expect(page.getByText(/Aging · In stock \d+ days/)).toHaveCount(1);
	await expect(page.getByText("Page 2")).toBeVisible();
	await expect(page.getByRole("button", { name: "Next" })).toBeFocused();
	await expect(page.getByRole("table", { name: "Vehicles" })).toBeVisible();
	await page.setViewportSize({ width: 360, height: 740 });
	await page.getByRole("button", { name: "Reset filters" }).press("Enter");
	await page.getByLabel("Missing photos only").press("Space");
	await page.getByRole("searchbox").fill("Corolla");
	await expect(page.getByRole("list", { name: "Vehicles" })).toBeVisible();
	await expect(page.getByText("Q7-1002")).toBeVisible();
	await expect(page.getByText(/No listing photos/)).toHaveCount(1);
	await expect(page.getByText("CT-2001")).toHaveCount(0);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
	await dealership.press("Home");
	await expect(page.getByText("CT-2001")).toBeVisible();
	await expect(page.getByRole("searchbox")).toHaveValue("");
});
for (const [device, width, height, note] of [
	["desktop", 1440, 960, "Schedule a photo shoot"],
	["mobile", 390, 844, "Photographer confirmed"],
] as const) {
	test(`${device} proposal validation, history and keyboard focus`, async ({
		page,
	}) => {
		await db.insertInto("vehicles").values(fixtures).execute();
		await page.setViewportSize({ width, height });
		await signIn(page);
		const scope = { dealershipId, vehicleId: fixtures[0].id };
		const endpoint = "/api/v1/proposed-actions";
		const saved = await page.request.post(endpoint, {
			headers: { origin: new URL(page.url()).origin },
			data: { ...scope, status: "proposed", note: "Review photos" },
		});
		expect(saved.status()).toBe(200);
		await selectDistrict7(page);
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.getByRole("searchbox").fill("E2E-0");
		// Wait for the media-query subscription to replace the previous trigger.
		await expect(
			page.getByRole(device === "desktop" ? "table" : "list", {
				name: "Vehicles",
			}),
		).toBeVisible();
		const capture = async (state: string) => {
			if (process.env.QA_SCREENSHOTS)
				await page.screenshot({
					path: `${process.env.QA_SCREENSHOTS}/${device}-${state}.png`,
					fullPage: state === "dashboard",
				});
		};
		const open = page.getByRole("button", {
			name: "Review actions for E2E-0",
			exact: true,
		});
		await expect(
			page.getByRole("button", { name: /Review actions for/ }),
		).toHaveCount(1);
		await expect(open).toBeVisible();
		await capture("dashboard");
		await open.press("Enter");
		const panel = page.getByRole("dialog", { name: /Toyota Camry/ });
		await expect(panel.getByText(/820.000.000/)).toBeVisible();
		await expect(panel.getByText("Review photos")).toBeVisible();
		await expect(panel.getByText(/No listing photos/)).toBeVisible();
		await capture("detail");
		const submit = panel.getByRole("button", { name: "Record proposal" });
		await submit.press("Enter");
		await expect(panel.getByRole("alert")).toHaveText(
			"Choose an action status.",
		);
		await capture("validation");
		await panel.getByLabel("Action status").selectOption("in_progress");
		await panel.getByLabel(/Manager note/).fill(note);
		await submit.press("Enter");
		await expect(panel.getByText("Proposal recorded.")).toBeVisible();
		const latest = panel.getByRole("listitem").first();
		await expect(latest).toContainText(note);
		await expect(latest).toContainText("Linh Nguyen");
		await expect(latest.locator("time")).toHaveAttribute("datetime", /T/);
		await expect(panel.getByText("Review photos")).toBeVisible();
		expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
			true,
		);
		await capture("history");
		await page.keyboard.press("Escape");
		await expect(open).toBeFocused();
		await expect(page.getByText(/In progress .*Linh Nguyen/)).toBeVisible();
		await open.press("Enter");
		await expect(latest).toContainText(note);
		await panel.getByText("Close").click();
		await expect(open).toBeFocused();
		await expect(page.getByRole("searchbox")).toHaveValue("E2E-0");
	});
}
test.afterAll(async () => {
	await db.destroy();
});
