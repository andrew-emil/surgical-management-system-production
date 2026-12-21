import axiosClient, { refreshSession } from "../axiosClient";
import { setAccessToken } from "./tokenStore";
import type { MeResponse, RegisterPayload, VerifyResponse } from "../types/api";

/** The signed-in user, as the app uses it. Built from /api/auth/me, never from a decoded JWT. */
export interface AuthUser {
	id: string;
	name: string;
	firstName: string;
	lastName: string;
	email: string;
	avatarUrl: string | null;
	accountStatus: string;
	role: { id: number; name: string } | null;
	permissions: string[];
}

export function toAuthUser(me: MeResponse): AuthUser {
	return {
		id: me.id,
		name: me.name,
		firstName: me.firstName,
		lastName: me.lastName,
		email: me.email,
		avatarUrl: me.avatarUrl ?? null,
		accountStatus: me.accountStatus,
		role:
			me.roleId != null && me.roleName
				? { id: me.roleId, name: me.roleName }
				: null,
		permissions: me.permissions ?? [],
	};
}

export interface LoginInput {
	email: string;
	password: string;
}

export interface VerifyInput {
	email: string;
	code: string;
}

export interface ResetPasswordInput {
	email: string;
	token: string;
	newPassword: string;
}

/**
 * The auth endpoints. None of them go through the refresh-and-retry path: a 401 from login or
 * verify means "wrong credentials", not "expired session", and retrying it would be nonsense.
 */
export async function login(input: LoginInput): Promise<{ message: string }> {
	const { data } = await axiosClient.post<{ message: string }>("/auth/login", input, {
		skipAuthRefresh: true,
		skipSessionExpired: true,
	});
	return data;
}

/**
 * Exchanges the emailed code for a session. The access token is kept in memory; the refresh token
 * arrives as an HttpOnly cookie that JavaScript never sees.
 */
export async function verifyOtp(input: VerifyInput): Promise<AuthUser> {
	const { data } = await axiosClient.post<VerifyResponse>("/auth/verify", input, {
		skipAuthRefresh: true,
		skipSessionExpired: true,
	});

	setAccessToken(data.authResult.token);
	return fetchMe();
}

export async function fetchMe(): Promise<AuthUser> {
	const { data } = await axiosClient.get<MeResponse>("/auth/me");
	return toAuthUser(data);
}

export async function refresh(): Promise<string | null> {
	return refreshSession();
}

export async function logout(): Promise<void> {
	try {
		await axiosClient.post("/auth/logout", undefined, {
			skipAuthRefresh: true,
			skipSessionExpired: true,
		});
	} finally {
		setAccessToken(null);
	}
}

export async function register(payload: RegisterPayload): Promise<string> {
	const { data } = await axiosClient.post<{ id: string }>("/auth/register", payload, {
		skipAuthRefresh: true,
		skipSessionExpired: true,
	});
	return data.id;
}

/**
 * Always resolves. The API answers the same way for a known and an unknown address, so the UI
 * cannot be used to find out who has an account; the message says "if that address is registered".
 */
export async function requestPasswordReset(email: string): Promise<void> {
	await axiosClient.patch(
		"/auth/forget-password",
		{ email },
		{ skipAuthRefresh: true, skipSessionExpired: true }
	);
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
	await axiosClient.post("/auth/reset-password", input, {
		skipAuthRefresh: true,
		skipSessionExpired: true,
	});
}
