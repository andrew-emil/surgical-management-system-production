import axiosClient from "../axiosClient";
import type { Permission, Role } from "../types/api";
import { getApiMessage } from "../types/errors";

export async function fetchRoles(): Promise<{ roles: Role[] } | { error: string }> {
	try {
		// GET /api/roles answers a bare array. Reading data.roles off it left the list empty while
		// the API was returning four roles, so accept both shapes.
		const { data } = await axiosClient.get<Role[] | { roles: Role[] }>("/roles");
		return { roles: Array.isArray(data) ? data : (data.roles ?? []) };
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
