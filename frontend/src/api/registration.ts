import axiosClient from "../axiosClient";
import type {
	AffiliationSummary,
	Department,
	RegisterPayload,
} from "../types/api";

interface RoleResponse {
	id: number;
	name: string;
	description?: string | null;
	hierarchyLevel?: number;
	isSystemRole?: boolean;
}

/** The roles a visitor can pick on the registration form. Public endpoint. */
export async function fetchRegistrationRoles(): Promise<
	Array<{ id: number; name: string }>
> {
	const { data } = await axiosClient.get<RoleResponse[]>("/roles");
	return data.map((role) => ({ id: role.id, name: role.name }));
}

/** Affiliations, for the first step of the registration form. Public endpoint. */
export async function fetchAffiliations(): Promise<AffiliationSummary[]> {
	const { data } = await axiosClient.get<AffiliationSummary[]>("/affiliations");
	return data;
}

/** Departments of one affiliation. Public endpoint: the form needs it before sign-up. */
export async function fetchDepartments(
	affiliationId: number
): Promise<Department[]> {
	const { data } = await axiosClient.get<Department[]>(
		`/departments/affiliation/${affiliationId}`
	);
	return data.map((department) => ({
		id: department.id,
		name: department.name,
		affiliationId: department.affiliationId,
	}));
}

export type { RegisterPayload };
