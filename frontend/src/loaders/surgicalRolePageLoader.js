import { fetchSurgicalRoles } from "../services/apiSurgery";

export async function surgicalRolePageLoader() {
	const surgicalRole = await fetchSurgicalRoles();
	return surgicalRole;
}
