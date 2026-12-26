import { defineConfig, devices } from "@playwright/test";

/**
 * The suite runs against a stack that is already up: the compose stack by default, or whatever
 * E2E_BASE_URL points at. It never starts the stack itself, because the point of these scripts is to
 * test the thing a person runs, not a development server.
 *
 * One worker: scripts 4 and 5 change state that another script could observe (lockout counters,
 * created surgeries), so they run in order and alone.
 */
export default defineConfig({
	testDir: "./e2e/specs",
	timeout: 60_000,
	expect: { timeout: 10_000 },
	fullyParallel: false,
	workers: 1,
	retries: 0,
	reporter: [["list"], ["html", { open: "never", outputFolder: "e2e/report" }]],
	use: {
		baseURL: process.env.E2E_BASE_URL ?? "http://localhost:8080",
		trace: "retain-on-failure",
		screenshot: "only-on-failure",
		video: "off",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
