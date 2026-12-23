import { fetchPermissions } from "../services/apiRoles";
import { ensureSession } from "../api/session";

export async function roleAssignmentLoader(): Promise<Awaited<ReturnType<typeof fetchPermissions>>> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchPermissions();
}
