import axiosClient from "../axiosClient";
import type {
	TrainingProgressItem,
	UpdateAccountResponse,
	UserProfile,
} from "../types/api";

export async function fetchProfile(): Promise<UserProfile> {
	const { data } = await axiosClient.get<UserProfile>("/users");
	return data;
}

export async function fetchTrainingProgress(): Promise<TrainingProgressItem[]> {
	const { data } = await axiosClient.get<TrainingProgressItem[]>(
		"/users/training/progress"
	);
	return data;
}

export interface AccountUpdate {
	firstName: string;
	lastName: string;
	email: string;
	phoneNumber: string;
	oldPassword?: string;
	newPassword?: string;
	avatar?: File | null;
}

/**
 * PATCH /api/users is a multipart form on the API side, so the fields go up as FormData. The
 * avatar is sent as the file itself, not as base64 in a JSON string.
 */
export async function updateAccount(
	update: AccountUpdate
): Promise<UpdateAccountResponse> {
	const form = new FormData();
	form.append("firstName", update.firstName);
	form.append("lastName", update.lastName);
	form.append("email", update.email);
	form.append("phoneNumber", update.phoneNumber);

	if (update.oldPassword) form.append("oldPassword", update.oldPassword);
	if (update.newPassword) form.append("newPassword", update.newPassword);
	if (update.avatar) form.append("avatar", update.avatar);

	// No explicit Content-Type: the browser has to set it so the multipart boundary is included.
	const { data } = await axiosClient.patch<UpdateAccountResponse>("/users", form);
	return data;
}

export async function deleteAccount(): Promise<void> {
	await axiosClient.delete("/users");
}
