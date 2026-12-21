import axiosClient from "../axiosClient";
import type { NotificationItem } from "../hooks/useNotifications";
import type { NotificationsResponse } from "../types/api";

export interface NotificationsPage {
	notifications: NotificationItem[];
	unreadCount: number;
}

export async function fetchNotifications(): Promise<NotificationsPage> {
	const { data } = await axiosClient.get<NotificationsResponse>("/notifications", {
		params: { page: 1, pageSize: 20 },
	});

	return {
		notifications: (data.notifications?.items ?? []).map(toNotificationItem),
		unreadCount: data.unreadCount ?? 0,
	};
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
	await axiosClient.patch(`/notifications/${notificationId}/read`);
}

export async function markAllNotificationsAsRead(): Promise<number> {
	const { data } = await axiosClient.patch<{ updatedCount: number }>(
		"/notifications/read-all"
	);
	return data.updatedCount;
}

export function toNotificationItem(notification: {
	id: string;
	title?: string;
	message?: string;
	type?: string;
	isRead?: boolean;
	createdAt?: string;
}): NotificationItem {
	return {
		id: notification.id,
		title: notification.title,
		message: notification.message,
		type: notification.type,
		read: notification.isRead ?? false,
		datetime: notification.createdAt,
	};
}
