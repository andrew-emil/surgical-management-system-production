import axiosClient from "../axiosClient";
import type { Affiliation } from "../types/api";
import { getApiMessage } from "../types/errors";

export async function fetchAffiliations(): Promise<
	{ affiliations: Affiliation[] } | { error: string }
> {
	try {
		const { data } = await axiosClient.get<{ affiliations: Affiliation[] }>("/affiliation");
		return { affiliations: data.affiliations };
	} catch (error) {
		return { error: getApiMessage(error, "Error fetching Affiliations") };
	}
}
