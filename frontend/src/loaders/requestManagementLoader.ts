import { fetchUserSurgeries } from "../services/apiSurgery";
import type { Surgery } from "../types/api";

export async function requestManagementLoader(): Promise<Surgery[]> {
	return fetchUserSurgeries();
}
