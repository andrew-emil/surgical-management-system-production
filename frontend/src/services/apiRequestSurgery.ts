import axiosClient from "../axiosClient";
import { ApiError, getApiMessage, toApiFailure } from "../types/errors";

export async function requestForSurgery(dataToSend: Record<string, unknown>): Promise<void> {
	try {
		await axiosClient.post("/auth-requests", dataToSend, { withCredentials: true });
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error adding request"));
	}
}

export async function fetchSurgeryRequests(surgeryId: string): Promise<unknown[]> {
	try {
		const { data } = await axiosClient.get<{ requests: unknown[] }>(
			`/auth-requests/${surgeryId}/request`,
			{ withCredentials: true }
		);
		return data.requests;
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error fetching requests"));
	}
}

export async function handleApproveOrRejectRequest(
	isApproved: boolean,
	id: string
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.patch<{ message: string }>(
			`/auth-requests/${id}/${isApproved ? "approve" : "reject"}`,
			{ withCredentials: true }
		);
		return { message: data.message };
	} catch (error) {
		return {
			error: getApiMessage(
				error,
				isApproved ? "Error approving request" : "Error rejecting request"
			),
		};
	}
}
