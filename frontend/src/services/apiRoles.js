import axiosClient from "../axiosClient";

export async function fetchRoles() {
	try {
		const { data } = await axiosClient.get("/roles");

		return { roles: data.roles };
	} catch (error) {
		console.log(error);
		return { error: error.response?.data?.message || "Error fetching roles" };
	}
}

export async function fetchPermissions() {
	try {
		const { data } = await axiosClient.get("/roles/permissions", {
			withCredentials: true,
		});

		return data;
	} catch (error) {
		console.log(error);
		return {
			error: error.response?.data?.message || "Error fetching permissions",
		};
	}
}

export async function assignRolePermissions(roleId, permissions) {
	try {
		const { data } = await axiosClient.put(
			`/roles/assign-perm/${roleId}`,
			{ permissions },
			{ withCredentials: true }
		);

		return { message: data.message };
	} catch (error) {
		console.log(error);
		return {
			error: error.response?.data?.message || "Error fetching permissions",
		};
	}
}
