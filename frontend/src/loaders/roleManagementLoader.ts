import { fetchRoles } from "../services/apiRoles";
import { ensureSession } from "../api/session";

export async function roleManagementLoader(): Promise<
	Awaited<ReturnType<typeof fetchRoles>>
> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchRoles();
}
