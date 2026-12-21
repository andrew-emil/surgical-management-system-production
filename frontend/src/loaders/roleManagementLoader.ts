import { fetchRoles } from "../services/apiRoles";

export async function roleManagementLoader(): Promise<
	Awaited<ReturnType<typeof fetchRoles>>
> {
	return fetchRoles();
}
