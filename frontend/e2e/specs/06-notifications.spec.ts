import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, apiLogin, signInThroughUi } from "../support/api";

/**
 * The stream is one per signed-in user, so the write must come from a session that is not the page's
 * own: a second browser context signs in and acts, the first receives it without a reload.
 *
 * Two things this script learned the hard way, both kept as comments because they cost an hour:
 * - the notification body is validated, so the message must be long enough to pass (a one-word
 *   message is a 400, not a delivered event);
 * - the token used for the write has to be minted *after* the page signs in, because signing in again
 *   for the same account is what the API treats as the current session.
 */
test("6. a second session's action arrives over the stream without a reload", async ({
	browser,
	request,
}) => {
	const first = await browser.newContext();
	const pageA = await first.newPage();

	const streams: string[] = [];
	pageA.on("request", (r) => {
		if (r.url().includes("/api/notifications/stream")) streams.push(r.url());
	});
	pageA.on("response", (r) => {
		if (r.url().includes("/api/notifications/stream")) {
			expect(r.status(), "the stream is accepted").toBe(200);
		}
	});

	await signInThroughUi(pageA, ADMIN_EMAIL, ADMIN_PASSWORD);
	await expect.poll(() => streams.length, { timeout: 15_000 }).toBeGreaterThan(0);

	const badge = pageA.locator("header .MuiBadge-badge").first();
	await expect(badge).toBeVisible();
	const before = Number(await badge.innerText());

	const second = await browser.newContext();
	const pageB = await second.newPage();
	await signInThroughUi(pageB, ADMIN_EMAIL, ADMIN_PASSWORD);

	// A session minted after both pages are in, so the write is not racing a login.
	const session = await apiLogin(request);
	const title = `E2E notification ${Date.now()}`;
	const post = await request.post("/api/notifications", {
		headers: { Authorization: `Bearer ${session.token}` },
		data: {
			recipientUserId: session.userId,
			type: "ScheduleUpdate",
			title,
			message: "sent by the end-to-end suite so the body passes validation",
			sendEmail: false,
		},
	});
	expect([200, 201, 202], `notification write -> ${post.status()}`).toContain(post.status());

	// No reload between the write and the badge moving.
	await expect
		.poll(async () => Number(await badge.innerText()), { timeout: 15_000 })
		.toBeGreaterThan(before);

	await first.close();
	await second.close();
});
