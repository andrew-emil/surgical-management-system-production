import { fetchPermissions } from "../services/apiRoles";

export async function roleAssignmentLoader(): Promise<Awaited<ReturnType<typeof fetchPermissions>>> {
	return fetchPermissions();
}
