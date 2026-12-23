import { fetchSurgicalRoles } from "../services/apiSurgicalRole";
import { ensureSession } from "../api/session";

export async function surgicalRolePageLoader(): Promise<Awaited<ReturnType<typeof fetchSurgicalRoles>>> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchSurgicalRoles();
}
