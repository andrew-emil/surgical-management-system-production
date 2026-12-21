import axiosClient from "../axiosClient";
import type { Permission, Role } from "../types/api";
import { getApiMessage } from "../types/errors";

export async function fetchRoles(): Promise<{ roles: Role[] } | { error: string }> {
	try {
		const { data } = await axiosClient.get<{ roles: Role[] }>("/roles");
		return { roles: data.roles };
	} catch (error) {
		return { error: getApiMessage(error, "Error fetching roles") };
	}
}

export async function fetchPermissions(): Promise<Permission[] | { error: string }> {
	try {
		const { data } = await axiosClient.get<Permission[]>("/roles/permissions", {
			withCredentials: true,
		});
		return data;
	} catch (error) {
		return { error: getApiMessage(error, "Error fetching permissions") };
	}
}

export async function assignRolePermissions(
	roleId: number,
	permissions: string[]
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.put<{ message: string }>(
			`/roles/assign-perm/${roleId}`,
			{ permissions },
			{ withCredentials: true }
		);

		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error fetching permissions") };
	}
}
