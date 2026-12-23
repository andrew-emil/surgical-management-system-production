import { fetchUserSurgeries } from "../services/apiSurgery";
import type { Surgery } from "../types/api";
import { ensureSession } from "../api/session";

export async function requestManagementLoader(): Promise<Surgery[]> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchUserSurgeries();
}
