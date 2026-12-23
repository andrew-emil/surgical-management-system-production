import { fetchSurgeriesWithOpenSlots } from "../services/apiSurgery";
import { ensureSession } from "../api/session";

export async function openSlotsLoader(): Promise<Awaited<ReturnType<typeof fetchSurgeriesWithOpenSlots>>> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchSurgeriesWithOpenSlots();
}
