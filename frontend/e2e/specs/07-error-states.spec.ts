import { expect, test } from "@playwright/test";
import { signInThroughUi } from "../support/api";

/**
 * The API is made to fail at the network layer rather than stopped, so the script is repeatable and
 * does not need the stack's lifecycle: an aborted request is what a stopped container looks like to
 * the browser.
 */
test("7. a failing API gives an error state and a retry, not a white screen", async ({ page }) => {
	await signInThroughUi(page);

	await page.route("**/api/surgeries**", (route) => route.abort("connectionrefused"));
	await page.goto("/surgeries");
	await page.waitForTimeout(1500);

	const body = await page.locator("body").innerText();
	expect(body.trim().length, "the page still renders something").toBeGreaterThan(20);
	expect(body, "an error is shown").toMatch(/error|wrong|failed|try again|retry|something went/i);
	expect(page.getByRole("button", { name: /retry|try again/i }).first()).toBeVisible();

	await page.unroute("**/api/surgeries**");
	await page.getByRole("button", { name: /retry|try again/i }).first().click();
	await page.waitForTimeout(1500);
	const after = await page.locator("body").innerText();
	expect(after).not.toMatch(/^$/);
});
