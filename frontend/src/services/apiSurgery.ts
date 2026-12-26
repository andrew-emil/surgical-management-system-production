import axiosClient from "../axiosClient";
import type { PagedResult, Surgery, SurgicalRole } from "../types/api";
import { ApiError, toApiFailure } from "../types/errors";

/** One row of GET /api/surgeries. */
export interface SurgeryApiRow {
	id: string;
	title: string;
	status: string;
	scheduledStartAt: string;
	scheduledEndAt: string;
	affiliationName: string;
	departmentName: string;
	procedureTypeName: string;
	leadSurgeonName: string;
	totalSlots: number;
	approvedTeamCount: number;
	openSlotsCount: number;
	cptCode: string;
	icdCode: string;
}

/**
 * The screens still read the old Node row shape (`name`, `date`, `time`, `stars`). Rather than
 * change every screen in the same commit, the API row is mapped here once, carrying both the new
 * fields and the legacy aliases the screens read.
 */
export function toSurgeryRow(row: SurgeryApiRow): Surgery {
	const start = new Date(row.scheduledStartAt);
	return {
		id: row.id,
		title: row.title,
		name: row.title,
		date: row.scheduledStartAt,
		time: Number.isNaN(start.getTime())
			? ""
			: start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
		status: row.status,
		cptCode: row.cptCode,
		icdCode: row.icdCode,
		affiliationName: row.affiliationName,
		departmentName: row.departmentName,
		procedureTypeName: row.procedureTypeName,
		leadSurgeonName: row.leadSurgeonName,
		totalSlots: row.totalSlots,
		approvedTeamCount: row.approvedTeamCount,
		openSlotsCount: row.openSlotsCount,
		stars: 0,
	};
}

export async function fetchUserSurgeries(): Promise<Surgery[]> {
	try {
		const { data } = await axiosClient.get<PagedResult<SurgeryApiRow>>("/surgeries", {
			params: { mine: true, pageSize: 100 },
		});
		return (data.items ?? []).map(toSurgeryRow);
	} catch (error) {
		throw new ApiError(toApiFailure(error, "error fetching surgeries"));
	}
}

export async function fetchSurgeryDetails(surgeryId: string): Promise<Surgery> {
	try {
		const { data } = await axiosClient.get<Surgery & { scheduledStartAt?: string }>(
			`/surgeries/${surgeryId}`
		);
		return {
			...data,
			name: data.title,
			date: data.scheduledStartAt,
			time: data.scheduledStartAt
				? new Date(data.scheduledStartAt).toLocaleTimeString([], {
						hour: "2-digit",
						minute: "2-digit",
					})
				: "",
			stars: Number((data as { averageRating?: number }).averageRating ?? 0),
		};
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error fetching surgery"));
	}
}

export async function fetchSurgeriesWithOpenSlots(): Promise<{
	surgeries: Surgery[];
	pagination: PagedResult<Surgery>;
}> {
	try {
		const { data } = await axiosClient.get<PagedResult<SurgeryApiRow>>("/surgeries/open-slots", {
			params: { page: 1, pageSize: 50 },
		});
		const surgeries = (data.items ?? []).map(toSurgeryRow);
		return {
			surgeries,
			pagination: {
				...data,
				items: surgeries,
			} as unknown as PagedResult<Surgery>,
		};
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
