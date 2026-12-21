import { fetchPermissions } from "../services/apiRoles";

export async function roleAssignmentLoader() {
	const permissions = await fetchPermissions();
	return permissions;
}
