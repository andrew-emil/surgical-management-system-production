import { fetchSurgeryRequests } from "../services/apiRequestSurgery";
import { ensureSession } from "../api/session";

export async function requestsForSurgeryLoader({
	params,
}: {
	params: Record<string, string | undefined>;
}): Promise<unknown[]> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return fetchSurgeryRequests(params.surgeryId ?? "");
}
