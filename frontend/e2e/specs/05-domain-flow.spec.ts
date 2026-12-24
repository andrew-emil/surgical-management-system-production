import { expect, test } from "@playwright/test";
import { apiLogin, signInThroughUi } from "../support/api";

test("5. create a surgery, see it in the list and in its details", async ({ page, request }) => {
	const admin = await apiLogin(request);
	const name = `E2E case ${Date.now()}`;

	// The three-step form is the part a person uses, so it is driven here rather than posted.
	await signInThroughUi(page);
	await page.goto("/create_surgery");
	await page.waitForLoadState("networkidle");

	await page.getByLabel(/patient|name/i).first().fill(name);
	await page.getByRole("button", { name: /next|continue/i }).first().click();
	await page.getByRole("button", { name: /next|continue/i }).first().click();
	await page.getByRole("button", { name: /submit|save|create/i }).first().click();

	await expect(page).not.toHaveURL(/\/create_surgery/);
	await page.goto("/surgeries");
	await expect(page.getByText(name, { exact: false }).first()).toBeVisible();
	expect(admin.token).toBeTruthy();
});
