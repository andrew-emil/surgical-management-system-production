import axiosClient from "../axiosClient";

export async function fetchSurgicalRoles() {
	try {
		const { data } = await axiosClient.get("/surgical-role", {
			withCredentials: true,
		});

		return { surgicalRoles: data };
	} catch (error) {
		console.log(error);
		return { error: error.response?.data?.message || "Error fetching roles" };
	}
}

export async function addSurgicalRole(payload) {
	try {
		const { data } = await axiosClient.post("/surgical-role", payload, {
			withCredentials: true,
		});

		return { message: data.message };
	} catch (error) {
		console.log(error);
		return { error: error.response?.data?.message || "Error adding role" };
	}
}

export async function deleteSurgicalRole(roleId) {
	try {
		await axiosClient.delete(`/surgical-role/${roleId}`, {
			withCredentials: true,
		});

		return { message: "Surgical Role Deleted successfully " };
	} catch (error) {
		console.log(error);
		return { error: error.response?.data?.message || "Error deleting role" };
	}
}

export async function updateSurgicalRole(payload, roleId) {
	try {
		const { data } = await axiosClient.put(
			`/surgical-role/${roleId}`,
			payload,
			{
				withCredentials: true,
			}
		);
		return { message: data.message };
	} catch (error) {
		console.log(error);
		return { error: error.response?.data?.message || "Error Editing role" };
	}
}
