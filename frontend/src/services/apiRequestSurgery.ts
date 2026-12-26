import axiosClient from "../axiosClient";
import { ApiError, getApiMessage, toApiFailure } from "../types/errors";

/**
 * The old Node surface was /auth-requests; the .NET API puts participation requests under the
 * surgery they belong to, so the surgery id is required.
 */
export async function requestForSurgery(dataToSend: Record<string, unknown>): Promise<void> {
	const surgeryId = String(dataToSend.surgeryId ?? dataToSend.surgery ?? "");
	if (!surgeryId) throw new ApiError(toApiFailure(new Error("Missing surgery id"), "Missing surgery id"));

	const body = {
		surgicalRoleId: Number(dataToSend.surgicalRoleId ?? dataToSend.role ?? 0),
		applicantNotes: dataToSend.notes ?? dataToSend.applicantNotes ?? undefined,
	};

	try {
		await axiosClient.post(`/surgeries/${surgeryId}/participation-requests`, body, {
			withCredentials: true,
		});
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error adding request"));
	}
}

export async function fetchSurgeryRequests(surgeryId: string): Promise<unknown[]> {
	try {
		const { data } = await axiosClient.get<unknown[]>(
			`/surgeries/${surgeryId}/participation-requests`,
			{ withCredentials: true }
		);
		return Array.isArray(data) ? data : [];
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error fetching requests"));
	}
}

export async function handleApproveOrRejectRequest(
	isApproved: boolean,
	id: string,
	surgeryId?: string,
	rejectionReason?: string
): Promise<{ message: string } | { error: string }> {
	try {
		if (!surgeryId) {
			return { error: "A surgery id is needed to decide a request." };
		}

		const { data } = await axiosClient.patch<{ status?: string }>(
			`/surgeries/${surgeryId}/participation-requests/${id}`,
			{ approve: isApproved, rejectionReason: isApproved ? undefined : rejectionReason ?? "" },
			{ withCredentials: true }
		);
		return { message: `Request ${data.status?.toLowerCase() ?? "updated"}.` };
	} catch (error) {
		return {
			error: getApiMessage(
				error,
				isApproved ? "Error approving request" : "Error rejecting request"
			),
		};
	}
}
