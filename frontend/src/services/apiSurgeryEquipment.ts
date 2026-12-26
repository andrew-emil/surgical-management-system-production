import axiosClient from "../axiosClient";
import type { SurgicalEquipment } from "../types/api";
import { ApiError, toApiFailure } from "../types/errors";

/** GET /api/surgical-equipments: the paged list, as the equipment screen needs it. */
export async function fetchEquipments(): Promise<SurgicalEquipment[]> {
	try {
		const { data } = await axiosClient.get<{ items?: SurgicalEquipment[] }>(
			"/surgical-equipments",
			{ params: { page: 1, pageSize: 100 } }
		);
		return data.items ?? [];
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error fetching equipment"));
	}
}

export async function createEquipment(
	equipmentData: Record<string, unknown>
): Promise<{ message: string; equipment: SurgicalEquipment }> {
	try {
		const { data } = await axiosClient.post<{
			message: string;
			equipment: SurgicalEquipment;
		}>("/surgery-equipments", equipmentData, { withCredentials: true });

		return { message: data.message, equipment: data.equipment };
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error creating equipment"));
	}
}
