import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, signInThroughUi } from "../support/api";

test("1. sign in: password, one-time code, dashboard, and no token readable by script", async ({
	page,
}) => {
	await signInThroughUi(page);
	await expect(page).not.toHaveURL(/\/login|\/otp/);

	// The token lives in an httpOnly cookie; nothing a script can read may carry it.
	const readable = await page.evaluate(() => ({
		cookie: document.cookie,
		storage: JSON.stringify({ ...localStorage }),
	}));
	expect(readable.cookie).not.toMatch(/token|bearer|eyJ/i);
	expect(readable.storage).not.toMatch(/eyJ/);

	// A signed-in visitor is not sent back to the login form.
	await page.goto("/login");
	await expect(page).not.toHaveURL(/\/login/);
});

test("1b. a wrong password does not get past the first step", async ({ page }) => {
	await page.goto("/login");
	await page.fill('input[type="email"]', ADMIN_EMAIL);
	await page.fill('input[type="password"]', "definitely-not-the-password");
	await page.click('button[type="submit"]');
	await expect(page).toHaveURL(/\/login/);
	await expect(page.getByRole("alert").first()).toBeVisible();
});
