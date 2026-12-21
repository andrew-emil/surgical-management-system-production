import axiosClient from "../axiosClient";
import type { SurgicalEquipment } from "../types/api";
import { ApiError, toApiFailure } from "../types/errors";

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
