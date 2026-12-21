import { fetchUserData } from "../services/apiUser";

export async function accountLoader(): Promise<Awaited<ReturnType<typeof fetchUserData>>> {
	return fetchUserData();
}
