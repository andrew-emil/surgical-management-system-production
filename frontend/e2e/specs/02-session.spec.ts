import { expect, test } from "@playwright/test";
import { signInThroughUi } from "../support/api";

test("2. session: reload keeps it, refresh rotates, logout ends it", async ({ page }) => {
	await signInThroughUi(page);

	const refreshes: string[] = [];
	page.on("request", (r) => {
		if (r.url().includes("/api/auth/refresh")) refreshes.push(r.method());
	});

	await page.reload();
	await expect(page).not.toHaveURL(/\/login|\/otp/);
	expect(refreshes.length, "exactly one refresh on reload").toBe(1);

	await page.goto("/account").catch(() => undefined);
	await page.locator('header button[aria-label="account of current user"], header button[aria-label="Account menu"]')
		.first()
		.click();
	await page.getByRole("menuitem", { name: /log ?out/i }).click();
	await expect(page).toHaveURL(/\/login/);

	const cookies = await page.context().cookies();
	expect(cookies.filter((c) => /refresh|session/i.test(c.name)), "refresh cookie cleared").toHaveLength(0);

	await page.reload();
	await expect(page).toHaveURL(/\/login/);
});
