import { expect, test } from "@playwright/test";
import { signInThroughUi } from "../support/api";

const PAGES = [
	["dashboard", "/admin/dashboard"],
	["surgeries", "/surgeries"],
	["admin-users", "/admin/users"],
] as const;

/**
 * Screenshots are evidence for a human to review, not a pixel comparison: a failing diff on a font
 * hint would make the suite unusable on another machine.
 */
for (const [name, path] of PAGES) {
	test(`9. ${name} at 1440 and 390`, async ({ page }) => {
		await signInThroughUi(page);
		for (const width of [1440, 390]) {
			await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
			await page.goto(path);
			await page.waitForLoadState("networkidle");
			await page.screenshot({
				path: `e2e/screens/${name}-${width}.png`,
				fullPage: false,
			});
		}
		const body = await page.locator("body").innerText();
		expect(body.trim().length).toBeGreaterThan(20);
	});
}
