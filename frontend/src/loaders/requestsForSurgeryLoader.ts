import { fetchSurgeryRequests } from "../services/apiRequestSurgery";

export async function requestsForSurgeryLoader({
	params,
}: {
	params: Record<string, string | undefined>;
}): Promise<unknown[]> {
	return fetchSurgeryRequests(params.surgeryId ?? "");
}
