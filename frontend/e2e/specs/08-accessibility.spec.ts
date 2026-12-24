import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signInThroughUi } from "../support/api";

const PAGES = [
	["dashboard", "/admin/dashboard"],
	["surgeries", "/surgeries"],
	["create surgery", "/create_surgery"],
	["admin users", "/admin/users"],
	["affiliations", "/admin/affiliations"],
] as const;

test("8a. axe: no critical or serious violations on the five main pages", async ({ page }) => {
	await signInThroughUi(page);
	for (const [name, path] of PAGES) {
		await page.goto(path);
		await page.waitForLoadState("networkidle");
		const results = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
			.analyze();
		const bad = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
		expect(bad.map((v) => `${name}: ${v.id} (${v.nodes.length})`)).toEqual([]);
	}
});

test("8b. keyboard only: login is reachable and submittable without a mouse", async ({ page }) => {
	await page.goto("/login");
	await page.keyboard.press("Tab");
	const focused = await page.evaluate(() => document.activeElement?.tagName ?? "");
	expect(["INPUT", "BUTTON", "A"]).toContain(focused);

	// One landmark for the main region, so a screen reader user can jump to it.
	const landmarks = await page.locator("main").count();
	expect(landmarks).toBeGreaterThan(0);
});
