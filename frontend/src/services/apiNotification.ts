import axiosClient from "../axiosClient";
import type { NotificationsResult } from "../types/api";
import { ApiError, toApiFailure } from "../types/errors";

export async function fetchNotifications(userId: string): Promise<NotificationsResult> {
	try {
		const { data } = await axiosClient.get<NotificationsResult>(
			`/notification/${userId}`,
			{ withCredentials: true }
		);

		return { notifications: data.notifications, unreadCount: data.unreadCount };
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error loading notifications"));
	}
}

export async function markNotificationAsRead(
	notificationId: string,
	userId: string
): Promise<void> {
	try {
		await axiosClient.patch(
			"/notification",
			{ userId, notificationId },
			{ withCredentials: true }
		);
	} catch (error) {
		throw new ApiError(toApiFailure(error, "Error marking notification as read"));
	}
}
