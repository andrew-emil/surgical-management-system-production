import { fetchSurgeriesWithOpenSlots } from "../services/apiSurgery";

export async function openSlotsLoader(): Promise<Awaited<ReturnType<typeof fetchSurgeriesWithOpenSlots>>> {
	return fetchSurgeriesWithOpenSlots();
}
