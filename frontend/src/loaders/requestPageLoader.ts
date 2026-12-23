import { fetchSurgicalRoles } from "../services/apiSurgery";
import type { SurgicalRole } from "../types/api";
import { ensureSession } from "../api/session";

export async function requestPageLoader(): Promise<SurgicalRole[]> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchSurgicalRoles();
}
