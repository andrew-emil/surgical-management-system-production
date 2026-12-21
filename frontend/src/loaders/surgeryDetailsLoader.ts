import { fetchSurgeryDetails } from "../services/apiSurgery";
import type { Surgery } from "../types/api";

export async function loader({
	params,
}: {
	params: Record<string, string | undefined>;
}): Promise<Surgery> {
	return fetchSurgeryDetails(params.surgeryId ?? "");
}
