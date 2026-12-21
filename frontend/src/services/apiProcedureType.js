import axiosClient from "../axiosClient";

export async function addProcedureType(payload) {
	try {
		const { data } = await axiosClient.post("/procedure-types", payload, {
			withCredentials: true,
		});

		return { message: data.message };
	} catch (error) {
		console.log(error);
		return {
			error: error.response?.data?.message || "Error adding procedure type",
		};
	}
}

export async function getAllProcedureTypes() {
	try {
		const { data } = await axiosClient.get("/procedure-types", {
			withCredentials: true,
		});

		return { procedureTypes: data };
	} catch (error) {
		console.log(error);
		return {
			error: error.response?.data?.message || "Error fetching procedure type",
		};
	}
}

export async function getProcedureType(id) {
	try {
		const { data } = await axiosClient.get(`/procedure-types/${id}`, {
			withCredentials: true,
		});

		return { procedureType: data };
	} catch (error) {
		console.log(error);
		return {
			error: error.response?.data?.message || "Error fetching procedure type",
		};
	}
}

export async function deleteProcedureType(id){
    try {
			const response = await axiosClient.delete(`/procedure-types/${id}`, {
				withCredentials: true,
			});
            if(response.status === 204)
                return { message: response.data.message };

            throw Error("Error deleting procedure type");

		} catch (error) {
			console.log(error);
			return {
				error: error.response?.data?.message || "Error deleting procedure type",
			};
		}
}