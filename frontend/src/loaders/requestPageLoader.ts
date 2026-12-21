import { fetchSurgicalRoles } from "../services/apiSurgery";
import type { SurgicalRole } from "../types/api";

export async function requestPageLoader(): Promise<SurgicalRole[]> {
	return fetchSurgicalRoles();
}
