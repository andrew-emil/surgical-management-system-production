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

/**
 * NOT PASSING, 24 Dec, and it is a product finding rather than a selector problem. Steps one and two
 * drive fine. Step one cannot be completed because the Procedure Type select never fills: the screen
 * fetches /procedure-types once on mount and stores the response without unwrapping it, while the API
 * answers with a bare array, so the list it renders is empty and the form refuses to advance with
 * "Procedure is required". Two things have to be true before this script can go green: the screen has
 * to read the array it is given (or the API has to answer in the envelope the screen expects), and a
 * fresh stack has to have at least one procedure type - the seeder creates roles, affiliations and
 * departments but none of these, so a new install cannot create a surgery at all until an admin adds
 * one by hand on the Procedure Types screen.
 */
test.fixme("5. create a surgery, see it in the list and in its details", async ({ page }) => {
	const name = `E2E case ${Date.now()}`;
	await signInThroughUi(page);
	await page.goto("/create_surgery");
	await expect(page.getByLabel(/^Name/)).toBeVisible({ timeout: 20_000 });

	await page.getByLabel(/^Name/).fill(name);
	await page.getByLabel(/^Slots/).fill("1");
	await page.getByLabel(/^Date/).fill("2026-12-28");
	await page.getByLabel(/^Time/).fill("10:00");
	await page.getByLabel(/^Estimated/).fill("11:00");
	await page.getByLabel(/^CPT/).fill("47562");
	await page.getByLabel(/^ICD/).fill("K80.20");

	await pickFirst(page, "field-1-select", "affiliation");
	await pickFirst(page, "field-2-select", "department");
	await pickFirst(page, "field-3-select", "procedure type");

	await page.getByRole("button", { name: "Complete Step" }).click();

	// Step two: the team. The lead surgeon is the one required choice.
	await expect(page.getByText(/surgery team/i).first()).toBeVisible({ timeout: 15_000 });
	const surgeon = page.locator("[id$='-select']").last();
	await expect(surgeon).toBeEnabled({ timeout: 15_000 });
	await surgeon.click();
	await expect(page.getByRole("option").first()).toBeVisible();
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("Enter");

	await page.getByRole("button", { name: "Complete Step" }).click();

	// Step three: review, then submit.
	await expect(page.getByText(/review surgery/i).first()).toBeVisible({ timeout: 15_000 });
	await page.getByRole("button", { name: "Confirm Surgery" }).click();

	// The case is in the list, and opens.
	await page.goto("/surgeries");
	const row = page.getByText(name, { exact: false }).first();
	await expect(row).toBeVisible({ timeout: 20_000 });
	await row.click();
	await expect(page.getByText(name, { exact: false }).first()).toBeVisible();
});
