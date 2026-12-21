import axiosClient from "../axiosClient";
import type { PagedResult, Surgery, SurgicalRole } from "../types/api";
import { ApiError, toApiFailure } from "../types/errors";

export async function fetchUserSurgeries(): Promise<Surgery[]> {
	try {
		const { data } = await axiosClient.get<{ surgeries: Surgery[] }>(
			"/surgery/surgeries",
			{ withCredentials: true }
		);
		return data.surgeries;
	} catch (error) {
		throw new ApiError(toApiFailure(error, "error fetching surgeries"));
	}
}

export async function fetchSurgeryDetails(surgeryId: string): Promise<Surgery> {
	try {
		const { data } = await axiosClient.get<{ surgery: Surgery }>(
			`/surgery/get-surgery/${surgeryId}`,
			{ withCredentials: true }
		);
		return data.surgery;
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error fetching surgery"));
	}
}

export async function fetchSurgeriesWithOpenSlots(): Promise<{
	surgeries: Surgery[];
	pagination: PagedResult<Surgery>;
}> {
	try {
		const { data } = await axiosClient.get<{
			surgeries: Surgery[];
			pagination: PagedResult<Surgery>;
		}>("/surgery/open-slots", { withCredentials: true });

		return { surgeries: data.surgeries, pagination: data.pagination };
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error fetching surgeries"));
	}
}

export async function fetchSurgicalRoles(): Promise<SurgicalRole[]> {
	try {
		const { data } = await axiosClient.get<SurgicalRole[]>("/surgical-role", {
			withCredentials: true,
		});
		return data;
	} catch (error) {
		throw new ApiError(toApiFailure(error, "error fetching data"));
	}
}
