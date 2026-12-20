import { db } from "@inventory/database";
import { expect, test } from "@playwright/test";
import { browserVehicleIds, recoverFixtures } from "../src/testFixtures";

const dealershipId = "00000000-0000-4000-8000-000000000011";
const fixtures = browserVehicleIds.map((id, i) => ({
	id,
	dealership_id: dealershipId,
	stock_number: `E2E-${i}`,
	status: "reserved" as const,
	stocked_on: "2000-01-01",
}));
test.beforeEach(async () => {
	await recoverFixtures({ resetAuth: true });
	await db.insertInto("vehicles").values(fixtures).execute();
});
test.afterEach(async () => {
	await recoverFixtures();
});
test("review assigned inventory on desktop and by keyboard on a narrow screen", async ({
	page,
	request,
}) => {
	async function signIn(email: string) {
		const mailpit = "http://127.0.0.1:8025/api/v1";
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
		await page
			.getByLabel("Six-digit code")
			.fill(mail.Text.match(/\b\d{6}\b/)[0]);
		await page.getByRole("button", { name: "Sign in" }).click();
		await expect(page.getByText("CT-2001")).toBeVisible();
	}
	await signIn("linh.nguyen@example.test");
	const scope = { dealershipId, vehicleId: fixtures[0].id };
	const endpoint = "/api/v1/proposed-actions";
	const saved = await page.request.post(endpoint, {
		headers: { origin: new URL(page.url()).origin },
		data: { ...scope, status: "proposed", note: "Review photos" },
	});
	expect(saved.status()).toBe(200);
	const history = await page.request.get(endpoint, { params: scope });
	expect(await history.json()).toEqual([await saved.json()]);
	const dealership = page.getByRole("combobox", { name: "Dealership" });
	await dealership.press("End");
	await expect(dealership).toHaveValue(dealershipId);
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
	await page.getByRole("button", { name: "Sign out" }).click();
	await expect(page.getByLabel("Work email")).toBeVisible();
	await signIn("minh.tran@example.test");
	await expect(dealership.locator("option")).toHaveCount(1);
	const denied = await page.request.get(
		`/api/v1/inventory?dealershipId=${dealershipId}`,
	);
	expect(denied.status()).toBe(403);
});
test.afterAll(async () => {
	await db.destroy();
});
