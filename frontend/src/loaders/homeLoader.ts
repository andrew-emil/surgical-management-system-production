import { fetchUserSurgeries } from "../services/apiSurgery";
import type { Surgery } from "../types/api";

export async function homeLoader(): Promise<Surgery[]> {
	return fetchUserSurgeries();
}
