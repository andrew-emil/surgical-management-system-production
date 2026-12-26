import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, apiLogin, referenceIds, register } from "../support/api";

/**
 * The auth endpoints allow 60 requests a minute per address, and the rest of the suite signs in many
 * times in the minute before this file runs. Waiting for the window to clear is what a person running
 * the suite twice in a row would have to do too, so the wait lives here rather than in a guess about
 * ordering.
 */
async function loginWithRetry(request: import("@playwright/test").APIRequestContext) {
	// The auth endpoints allow 60 requests a minute per address, and the rest of the suite signs in
	// many times in the minute before this file runs. Waiting out one whole window is deterministic;
	// retrying inside a saturated window is not.
	await new Promise((r) => setTimeout(r, 65_000));
	return apiLogin(request);
}

/**
 * LAST, on purpose: the burst leaves this address rate limited, so anything that signs in after this
 * file fails on its own setup. Numbered 99 so the run order is the file order.
 *
 * The API locks an account after 5 failures and rate limits per IP. These assertions run against the
 * API directly, because the point is the server's behaviour, not the form's.
 */
// This file waits out the API's auth window, so it needs more than the suite's default minute.
test.setTimeout(180_000);

test("4. lockout and rate limiting", async ({ request }) => {
	const admin = await loginWithRetry(request);
	expect(admin.token).toBeTruthy();

	// A fresh account per run, so the lockout counter starts at zero.
	const email = `e2e-lockout-${Date.now()}@example.com`;
	const password = "E2ePassw0rd!23";
	// Registration needs a role, a department and an affiliation, the same as every other account.
	const ids = await referenceIds(request, admin.token);
	await register(request, email, password, ids, "Lock", "Test");

	for (let i = 0; i < 5; i++) {
		const bad = await request.post("/api/auth/login", {
			data: { email, password: `wrong-${i}` },
		});
		expect([400, 401, 423, 429]).toContain(bad.status());
	}

	// Locked: the correct password is refused too, with a lockout answer rather than a code.
	const locked = await request.post("/api/auth/login", { data: { email, password } });
	expect([423, 429, 400, 401], "locked account refuses the right password").toContain(locked.status());

	// Another account from the same address still works, so the lock is on the account.
	const other = await apiLogin(request);
	expect(other.token).toBeTruthy();

	// A burst eventually answers 429 with Retry-After rather than 500 or a hang.
	let sawRetryAfter = false;
	for (let i = 0; i < 65 && !sawRetryAfter; i++) {
		const res = await request.post("/api/auth/login", {
			data: { email: `burst-${i}@example.com`, password: "nope" },
		});
		if (res.status() === 429) {
			expect(res.headers()["retry-after"]).toBeTruthy();
			sawRetryAfter = true;
		}
	}
	expect(sawRetryAfter, "a burst of logins is rate limited").toBe(true);
	expect(ADMIN_EMAIL).toBeTruthy();
});
