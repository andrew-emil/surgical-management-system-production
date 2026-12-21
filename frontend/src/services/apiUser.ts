import axiosClient from "../axiosClient";
import type { TrainingProgress, User } from "../types/api";
import { ApiError, getApiMessage, toApiFailure } from "../types/errors";

export async function fetchUserData(): Promise<{
	userData: User;
	progress: TrainingProgress;
}> {
	try {
		const [userRes, progressRes] = await Promise.all([
			axiosClient.get<{ user: User }>("/users", { withCredentials: true }),
			axiosClient.get<{ progress: TrainingProgress }>("/users/training/progress", {
				withCredentials: true,
			}),
		]);

		return { userData: userRes.data.user, progress: progressRes.data.progress };
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error fetching user data"));
	}
}

export async function updateUser(updateData: Record<string, unknown>): Promise<User> {
	try {
		const { data } = await axiosClient.patch<User>("/users", updateData, {
			withCredentials: true,
		});
		return data;
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error updating user data"));
	}
}

export async function deleteUser(): Promise<void> {
	try {
		await axiosClient.delete("/users", { withCredentials: true });
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error: something went wrong"));
	}
}

export async function login(
	formData: Record<string, unknown>
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.post<{ message: string }>("/users/login", formData);
		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error: something went wrong") };
	}
}

export async function verifyOTP(
	formData: Record<string, unknown>
): Promise<{ token: string } | { error: string }> {
	try {
		const { data } = await axiosClient.post<{ token: string }>("/users/verify", formData);
		return { token: data.token };
	} catch (error) {
		return { error: getApiMessage(error, "Error: something went wrong") };
	}
}

export async function register(
	formData: Record<string, unknown>
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.post<{ message: string }>("/users/register", formData);
		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error: something went wrong") };
	}
}

export async function resetPassword(
	formData: Record<string, unknown>
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.post<{ message: string }>(
			"/users/reset-password",
			formData
		);
		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error: something went wrong") };
	}
}

export async function forgetPassword(
	email: string
): Promise<{ message: string } | { error: string }> {
	try {
		const { data } = await axiosClient.post<{ message: string }>(
			`/users/forget-password?email=${email}`
		);
		return { message: data.message };
	} catch (error) {
		return { error: getApiMessage(error, "Error: something went wrong") };
	}
}
