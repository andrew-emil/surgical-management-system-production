import { fetchAffiliations } from "../services/apiAffiliation";
import { fetchRoles } from "../services/apiRoles";
import type { Affiliation, Role } from "../types/api";
import { ApiError, toApiFailure } from "../types/errors";

export async function registerLoader(): Promise<{
	roles: Role[];
	affiliations: Affiliation[];
}> {
	try {
		const [rolesResult, affiliationsResult] = await Promise.all([
			fetchRoles(),
			fetchAffiliations(),
		]);

		const roles = "error" in rolesResult ? [] : rolesResult.roles;
		const affiliations =
			"error" in affiliationsResult ? [] : affiliationsResult.affiliations;

		return { roles, affiliations };
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Something went wrong"));
	}
}
