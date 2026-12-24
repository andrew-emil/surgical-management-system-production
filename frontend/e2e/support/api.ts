import { expect, type APIRequestContext, type Page } from "@playwright/test";

/** The seed admin the compose file creates, from .env.example. */
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@example.com";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass1!";

export interface Session {
	token: string;
	userId: string;
	email: string;
	roleName: string;
}

/**
 * Signs in through the API rather than the form, for setup only: the browser scripts drive the UI,
 * and a helper that also drives the UI would test the form twice and hide which part broke.
 */
export async function apiLogin(
	request: APIRequestContext,
	email = ADMIN_EMAIL,
	password = ADMIN_PASSWORD
): Promise<Session> {
	const login = await request.post("/api/auth/login", { data: { email, password } });
	expect(login.status(), `login for ${email}`).toBe(200);

	// The development OTP sink is the only way a headless run can read the code; in any other
	// environment it is not mapped at all and this helper fails loudly rather than guessing.
	const otp = await request.get(`/api/dev/otp?email=${encodeURIComponent(email)}`);
	expect(otp.status(), "dev OTP sink (ASPNETCORE_ENVIRONMENT=Development)").toBe(200);
	const { code } = await otp.json();

	const verify = await request.post("/api/auth/verify", { data: { email, code } });
	expect(verify.status(), "verify").toBe(200);
	const body = await verify.json();
	return {
		token: body.authResult.token,
		userId: body.id,
		email: body.email,
		roleName: body.roleName,
	};
}

/**
 * Registration needs a role, a department and an affiliation, so the suite makes sure one of each
 * exists instead of assuming the seed data: a fresh stack seeds the admin and the reference lists,
 * but no departments.
 */
export async function referenceIds(
	request: APIRequestContext,
	adminToken: string
): Promise<{ roleId: number; departmentId: number; affiliationId: number }> {
	const auth = { Authorization: `Bearer ${adminToken}` };
	const affiliations = await (await request.get("/api/affiliations", { headers: auth })).json();
	const affiliationId = affiliations?.[0]?.id;
	expect(affiliationId, "an affiliation exists").toBeTruthy();

	// Departments are read per affiliation: there is no global list, and GET /api/departments is 405.
	const byAffiliation = await (
		await request.get(`/api/departments/affiliation/${affiliationId}`, { headers: auth })
	).json();
	let departmentId = Array.isArray(byAffiliation) ? byAffiliation[0]?.id : byAffiliation?.items?.[0]?.id;
	if (!departmentId) {
		const created = await request.post("/api/departments", {
			headers: auth,
			data: { name: `E2E department ${Date.now()}`, affiliationId },
		});
		expect([200, 201], `create department -> ${created.status()}`).toContain(created.status());
		const body = await created.json().catch(() => ({}));
		departmentId = body.id ?? body.departmentId;
	}

	// A fresh stack seeds roles, affiliations and departments but no procedure types, and the
	// create-surgery form requires one, so the suite makes its own before it drives that form.
	const procedures = await (await request.get("/api/procedure-types", { headers: auth })).json();
	const procedureList = Array.isArray(procedures) ? procedures : (procedures?.items ?? []);
	if (!procedureList.length) {
		const created = await request.post("/api/procedure-types", {
			headers: auth,
			data: {
				name: `E2E procedure ${Date.now()}`,
				supervisionCategory: "Supervised",
				standardCptCode: "47562",
			},
		});
		expect([200, 201], `create procedure type -> ${created.status()}`).toContain(created.status());
	}

	const roles = await (await request.get("/api/roles", { headers: auth })).json();
	const list = Array.isArray(roles) ? roles : (roles?.items ?? []);
	const nonAdmin = list.find((r: { name: string }) => r.name !== "Admin") ?? list[0];
	expect(nonAdmin?.id, "a non-admin role exists").toBeTruthy();
	return { roleId: nonAdmin.id, departmentId, affiliationId };
}

/** Registers an account and returns it, unapproved. */
export async function register(
	request: APIRequestContext,
	email: string,
	password: string,
	ids: { roleId: number; departmentId: number; affiliationId: number },
	firstName = "Test",
	lastName = "User"
): Promise<{ id?: string }> {
	const res = await request.post("/api/auth/register", {
		data: {
			firstName,
			lastName,
			email,
			phoneNumber: `0100${Date.now().toString().slice(-7)}`,
			password,
			...ids,
		},
	});
	expect([200, 201], `register ${email} -> ${res.status()}`).toContain(res.status());
	return (await res.json().catch(() => ({}))) as { id?: string };
}

/** Finds a user id by email through the admin list, so the suite never depends on a returned id. */
export async function findUserId(
	request: APIRequestContext,
	adminToken: string,
	email: string
): Promise<string> {
	const res = await request.get(`/api/users/list?page=1&pageSize=100&search=${encodeURIComponent(email)}`, {
		headers: { Authorization: `Bearer ${adminToken}` },
	});
	expect(res.status()).toBe(200);
	const body = await res.json();
	const items: Array<{ id: string; email: string }> = body.items ?? body.data ?? [];
	const found = items.find((u) => u.email?.toLowerCase() === email.toLowerCase());
	expect(found, `user ${email} in the admin list`).toBeTruthy();
	return found!.id;
}

export async function approve(
	request: APIRequestContext,
	adminToken: string,
	userId: string
): Promise<void> {
	const res = await request.post(`/api/users/${userId}/approve`, {
		headers: { Authorization: `Bearer ${adminToken}` },
	});
	expect([200, 204], `approve ${userId} -> ${res.status()}`).toContain(res.status());
}

/** Drives the real sign-in form, including the OTP screen, and leaves the browser signed in. */
export async function signInThroughUi(page: Page, email = ADMIN_EMAIL, password = ADMIN_PASSWORD) {
	await page.goto("/login");
	await page.fill('input[type="email"]', email);
	await page.fill('input[type="password"]', password);
	await page.click('button[type="submit"]');
	await page.waitForURL("**/otp");
	const code = await page.evaluate(async (address) => {
		const res = await fetch(`/api/dev/otp?email=${encodeURIComponent(address)}`);
		return (await res.json()).code as string;
	}, email);
	await page.locator('input[aria-label*="verification code"]').click();
	await page.keyboard.type(String(code), { delay: 20 });
	await page.waitForURL((url) => !url.pathname.startsWith("/otp"));
}
