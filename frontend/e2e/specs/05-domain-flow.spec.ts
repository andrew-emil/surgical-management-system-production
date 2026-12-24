import { expect, test } from "@playwright/test";
import { signInThroughUi } from "../support/api";

/**
 * The create-surgery screen is a three-step form: details, team, review. The selects are MUI
 * Selects that arrive disabled until the choice before them is made (department needs an
 * affiliation, procedure type needs a department), so every step waits for the control to be
 * enabled before it picks. Picking is done with the keyboard - focus the combobox, ArrowDown, Enter -
 * because that is how a keyboard user drives it and it does not depend on where the popup lands.
 */
async function pickFirst(page: import("@playwright/test").Page, id: string, what: string) {
	const select = page.locator(`#${id}`);
	await expect(select, `${what} becomes selectable`).toBeEnabled({ timeout: 15_000 });
	await select.click();
	await expect(page.getByRole("option").first(), `${what} has options`).toBeVisible({ timeout: 15_000 });
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("Enter");
	// A select that failed to take shows a zero-width space, which passes a "not empty" check, so the
	// assertion is for a real word.
	await expect(select).toHaveText(/[A-Za-z]/, { timeout: 10_000 });
}

test("5. create a surgery, see it in the list and in its details", async ({ page }) => {
	const stamp = Date.now();
	const name = `E2E case ${stamp}`;
	// A unique slot per run: the API refuses a surgeon who already leads a surgery at that time, so a
	// fixed date made the second run of the suite fail against the first run's case.
	// A slot a few days out, with the minute taken from the run so two runs cannot book the same one:
	// the API refuses a surgeon who already leads a surgery at that time, and a fixed slot made the
	// second run fail against the first run's case.
	const date = "2026-12-30";
	const hour = 8 + (stamp % 11);
	const minute = String(Math.floor(stamp / 11) % 60).padStart(2, "0");
	const startTime = `${String(hour).padStart(2, "0")}:${minute}`;
	const endTime = `${String(hour + 1).padStart(2, "0")}:${minute}`;
	await signInThroughUi(page);
	await page.goto("/create_surgery");
	await expect(page.getByLabel(/^Name/)).toBeVisible({ timeout: 20_000 });

	await page.getByLabel(/^Name/).fill(name);
	await page.getByLabel(/^Slots/).fill("1");
	await page.getByLabel(/^Date/).fill(date);
	await page.getByLabel(/^Time/).fill(startTime);
	await page.getByLabel(/^Estimated/).fill(endTime);
	await page.getByLabel(/^CPT/).fill("47562");
	await page.getByLabel(/^ICD/).fill("K80.20");

	await pickFirst(page, "field-1-select", "affiliation");
	await pickFirst(page, "field-2-select", "department");
	await pickFirst(page, "field-3-select", "procedure type");

	await page.getByRole("button", { name: "Complete Step" }).click();

	// Step two: the team. The lead surgeon is the one required choice.
	await expect(page.getByText(/surgery team/i).first()).toBeVisible({ timeout: 15_000 });
	// The signed-in admin is the lead surgeon, so the case lands on the list this session reads
	// ("my surgeries"). Picking whichever surgeon happens to be first made the script pass alone and
	// fail in a full run, where earlier scripts have added other accounts.
	const surgeon = page.locator("[id$='-select']").last();
	await expect(surgeon).toBeEnabled({ timeout: 15_000 });
	await surgeon.click();
	await expect(page.getByRole("option").first()).toBeVisible();
	const admin = page.getByRole("option", { name: /andrew|emil|admin/i }).first();
	if (await admin.count()) await admin.click();
	else {
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("Enter");
	}

	await page.getByRole("button", { name: "Complete Step" }).click();

	// Step three: review, then submit.
	await expect(page.getByText(/review surgery/i).first()).toBeVisible({ timeout: 15_000 });
	await page.getByRole("button", { name: "Confirm Surgery" }).click();

	// The screen navigates on success and stays put with an error on failure, so the wait is the
	// assertion: without it the script would walk to the list and report the wrong thing.
	await expect(page, "the create request is accepted").toHaveURL(/\/surgeries/, {
		timeout: 20_000,
	});

	// The case is in the list, and opens.
	const row = page.getByText(name, { exact: false }).first();
	await expect(row).toBeVisible({ timeout: 20_000 });
	await row.click();
	await expect(page.getByText(name, { exact: false }).first()).toBeVisible();
});
