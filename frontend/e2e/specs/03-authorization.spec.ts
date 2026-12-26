import { expect, test } from "@playwright/test";
import { apiLogin, approve, findUserId, referenceIds, register, signInThroughUi } from "../support/api";

test("3. authorization: a non-admin cannot reach admin by URL, and the API refuses a forced call", async ({
	page,
	request,
}) => {
	const admin = await apiLogin(request);
	const email = `e2e-user-${Date.now()}@example.com`;
	const password = "E2ePassw0rd!23";
	const ids = await referenceIds(request, admin.token);
	await register(request, email, password, ids);
	const id = await findUserId(request, admin.token, email);
	await approve(request, admin.token, id);

	await signInThroughUi(page, email, password);
	await page.goto("/admin/users");
	await expect(page, "a non-admin URL is not rendered").not.toHaveURL(/\/admin\/users/);

	const forced = await page.evaluate(async () => {
		const res = await fetch("/api/users/list?page=1&pageSize=5");
		return res.status;
	});
	expect([401, 403], "the API refuses the forced request").toContain(forced);
});
