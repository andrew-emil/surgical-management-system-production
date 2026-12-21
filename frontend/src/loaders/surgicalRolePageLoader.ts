import { fetchSurgicalRoles } from "../services/apiSurgicalRole";

export async function surgicalRolePageLoader(): Promise<Awaited<ReturnType<typeof fetchSurgicalRoles>>> {
	return fetchSurgicalRoles();
}
