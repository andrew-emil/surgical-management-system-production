import axiosClient from "../axiosClient";
import type { ProcedureType } from "../types/api";
import { getApiMessage } from "../types/errors";

export async function addProcedureType(
	payload: Record<string, unknown>
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.post<{ message: string }>(
			"/procedure-types",
			payload,
			{ withCredentials: true }
		);
		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error adding procedure type") };
	}
}

export async function getAllProcedureTypes(): Promise<
	{ procedureTypes: ProcedureType[] } | { error: string }
> {
	try {
		const { data } = await axiosClient.get<ProcedureType[]>("/procedure-types", {
			withCredentials: true,
		});
		return { procedureTypes: data };
	} catch (error) {
		return { error: getApiMessage(error, "Error fetching procedure type") };
	}
}

export async function getProcedureType(
	id: number
): Promise<{ procedureType: ProcedureType } | { error: string }> {
	try {
		const { data } = await axiosClient.get<ProcedureType>(`/procedure-types/${id}`, {
			withCredentials: true,
		});
		return { procedureType: data };
	} catch (error) {
		return { error: getApiMessage(error, "Error fetching procedure type") };
	}
}

export async function deleteProcedureType(
	id: number
): Promise<{ message: string } | { error: string }> {
	try {
		const response = await axiosClient.delete<{ message?: string }>(
			`/procedure-types/${id}`,
			{ withCredentials: true }
		);

		if (response.status === 204) return { message: response.data?.message ?? "Deleted" };

		throw new Error("Error deleting procedure type");
	} catch (error) {
		return { error: getApiMessage(error, "Error deleting procedure type") };
	}
}
