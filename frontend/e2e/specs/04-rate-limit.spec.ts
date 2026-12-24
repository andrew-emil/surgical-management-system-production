import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, apiLogin } from "../support/api";

/**
 * The API locks an account after 5 failures and rate limits per IP. These assertions run against the
 * API directly, because the point is the server's behaviour, not the form's.
 */
test("4. lockout and rate limiting", async ({ request }) => {
	const admin = await apiLogin(request);
	expect(admin.token).toBeTruthy();

	// A fresh account per run, so the lockout counter starts at zero.
	const email = `e2e-lockout-${Date.now()}@example.com`;
	const password = "E2ePassw0rd!23";
	const reg = await request.post("/api/auth/register", {
		data: { email, password, firstName: "Lock", lastName: "Test", confirmPassword: password },
	});
	expect([200, 201]).toContain(reg.status());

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
	for (let i = 0; i < 40 && !sawRetryAfter; i++) {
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
