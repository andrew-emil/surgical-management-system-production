import axiosClient from "../axiosClient";
import type { SurgicalRole } from "../types/api";
import { getApiMessage } from "../types/errors";

export async function fetchSurgicalRoles(): Promise<
	{ surgicalRoles: SurgicalRole[] } | { error: string }
> {
	try {
		const { data } = await axiosClient.get<SurgicalRole[]>("/surgical-role", {
			withCredentials: true,
		});
		return { surgicalRoles: data };
	} catch (error) {
		return { error: getApiMessage(error, "Error fetching roles") };
	}
}

export async function addSurgicalRole(
	payload: Record<string, unknown>
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.post<{ message: string }>(
			"/surgical-role",
			payload,
			{ withCredentials: true }
		);
		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error adding role") };
	}
}

export async function deleteSurgicalRole(
	roleId: number
): Promise<{ message: string } | { error: string }> {
	try {
		await axiosClient.delete(`/surgical-role/${roleId}`, { withCredentials: true });
		return { message: "Surgical Role Deleted successfully " };
	} catch (error) {
		return { error: getApiMessage(error, "Error deleting role") };
	}
}

export async function updateSurgicalRole(
	payload: Record<string, unknown>,
	roleId: number
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.put<{ message: string }>(
			`/surgical-role/${roleId}`,
			payload,
			{ withCredentials: true }
		);
		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error Editing role") };
	}
}
