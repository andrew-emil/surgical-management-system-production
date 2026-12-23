import { fetchSurgeryDetails } from "../services/apiSurgery";
import type { Surgery } from "../types/api";
import { ensureSession } from "../api/session";

export async function loader({
	params,
}: {
	params: Record<string, string | undefined>;
}): Promise<Surgery> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchSurgeryDetails(params.surgeryId ?? "");
}
