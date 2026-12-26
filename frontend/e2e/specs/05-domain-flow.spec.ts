import { expect, test, type Page } from "@playwright/test";
import { apiLogin, signInThroughUi } from "../support/api";

/**
 * The create-surgery screen is a three-step form: details, team, review. The selects are MUI
 * Selects that arrive disabled until the choice before them is made (department needs an
 * affiliation, procedure type needs a department), so every step waits for the control to be
 * enabled before it picks. Picking is done with the keyboard - focus the combobox, ArrowDown, Enter -
 * because that is how a keyboard user drives it and it does not depend on where the popup lands.
 */
async function pickFirst(page: Page, id: string, what: string) {
	const select = page.locator(`#${id}`);
	await expect(select, `${what} becomes selectable`).toBeEnabled({ timeout: 15_000 });
	await select.click();
	await expect(page.getByRole("option").first(), `${what} has options`).toBeVisible({
		timeout: 15_000,
	});
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("Enter");
	// A select that failed to take shows a zero-width space, which passes a "not empty" check, so the
	// assertion is for a real word.
	await expect(select).toHaveText(/[A-Za-z]/, { timeout: 10_000 });
}

interface Slot {
	date: string;
	startTime: string;
	endTime: string;
}

/**
 * A slot no earlier run is likely to be holding: a random day in the next two months and a random hour
 * and minute. The API refuses a surgeon who already leads a surgery at that time, so a fixed slot made
 * the second run of the suite fail against the first run's case.
 */
function randomSlot(): Slot {
	const day = new Date(Date.UTC(2026, 11, 26) + Math.floor(Math.random() * 56) * 86_400_000);
	const hour = 8 + Math.floor(Math.random() * 11);
	const minute = String(Math.floor(Math.random() * 60)).padStart(2, "0");
	return {
		date: day.toISOString().slice(0, 10),
		startTime: `${String(hour).padStart(2, "0")}:${minute}`,
		endTime: `${String(hour + 1).padStart(2, "0")}:${minute}`,
	};
}

async function fillAndSubmit(page: Page, name: string, slot: Slot) {
	await page.goto("/create_surgery");
	await expect(page.getByLabel(/^Name/)).toBeVisible({ timeout: 20_000 });

	await page.getByLabel(/^Name/).fill(name);
	await page.getByLabel(/^Slots/).fill("1");
	await page.getByLabel(/^Date/).fill(slot.date);
	await page.getByLabel(/^Time/).fill(slot.startTime);
	await page.getByLabel(/^Estimated/).fill(slot.endTime);
	await page.getByLabel(/^CPT/).fill("47562");
	await page.getByLabel(/^ICD/).fill("K80.20");

	await pickFirst(page, "field-1-select", "affiliation");
	await pickFirst(page, "field-2-select", "department");
	await pickFirst(page, "field-3-select", "procedure type");

	await page.getByRole("button", { name: "Complete Step" }).click();

	// Step two: the team. The lead surgeon is the one required choice. The signed-in admin is picked
	// when it is offered, so the case belongs to the session that will look for it.
	await expect(page.getByText(/surgery team/i).first()).toBeVisible({ timeout: 15_000 });
	const surgeon = page.locator("[id$='-select']").last();
	await expect(surgeon).toBeEnabled({ timeout: 15_000 });
	await surgeon.click();
	await expect(page.getByRole("option").first()).toBeVisible();
	const adminOption = page.getByRole("option", { name: /andrew|emil|admin/i }).first();
	if (await adminOption.count()) await adminOption.click();
	else {
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("Enter");
	}

	await page.getByRole("button", { name: "Complete Step" }).click();
	await expect(page.getByText(/review surgery/i).first()).toBeVisible({ timeout: 15_000 });
	await page.getByRole("button", { name: "Confirm Surgery" }).click();
}

test("5. create a surgery, see it in the list and in its details", async ({ page, request }) => {
	const name = `E2E case ${Date.now()}`;
	await signInThroughUi(page);

	// Two attempts at most: the booking rule can refuse a slot another run already holds, and a red
	// suite for that reason teaches a team to ignore its tests. Any other failure fails immediately.
	let accepted = false;
	let lastSlot: Slot | undefined;
	let lastMessage = "";
	for (let attempt = 1; attempt <= 2 && !accepted; attempt++) {
		lastSlot = randomSlot();
		await fillAndSubmit(page, name, lastSlot);
		await page.waitForTimeout(2500);
		accepted = !/\/create_surgery/.test(page.url());
		if (!accepted) {
			lastMessage = await page
				.locator('[role="alert"]')
				.first()
				.innerText()
				.catch(() => "");
			const bookingClash = /already leads a surgery/i.test(lastMessage);
			if (!bookingClash) break;
		}
	}
	expect(
		accepted,
		`create refused${lastSlot ? ` for slot ${lastSlot.date} ${lastSlot.startTime}` : ""}: ${lastMessage}`
	).toBe(true);

	// The case exists, and opens. It is found through the API rather than the list, because the list
	// this session reads is "my surgeries" and the lead surgeon is whichever account the picker
	// offered: asserting on the list made the script depend on which accounts earlier scripts created.
	const admin = await apiLogin(request);
	const listed = await request.get("/api/surgeries?page=1&pageSize=100", {
		headers: { Authorization: `Bearer ${admin.token}` },
	});
	expect(listed.status()).toBe(200);
	const body = await listed.json();
	const items: Array<{ id: string; title: string }> = body.items ?? body.data ?? [];
	const created = items.find((item) => item.title === name);
	expect(created, "the created case is in the list").toBeTruthy();

	await page.goto(`/surgeryDetails/${created!.id}`);
	await expect(page.getByText(name, { exact: false }).first()).toBeVisible({ timeout: 20_000 });
});
