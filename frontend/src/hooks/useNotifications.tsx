import { useEffect, useState } from "react";
import { useStateContext } from "../context/contextprovider";

/** A notification as the UI renders it. Field names follow the API payload. */
export interface NotificationItem {
	id: string;
	title?: string;
	message?: string;
	type?: string;
	read?: boolean;
	datetime?: string;
	[key: string]: unknown;
}

export const useNotifications = () => {
	const { socket, user } = useStateContext();
	const [notifications, setNotifications] = useState<NotificationItem[]>([]);
	const [unreadCount, setUnreadCount] = useState(0);

	useEffect(() => {
		if (!socket || !user?.id) return;

		const channel = `notification:${user.id}`;
		const notificationListener = (notification: NotificationItem) => {
			setNotifications((prev) => [notification, ...prev]);
			setUnreadCount((prev) => prev + 1);
		};

		socket.on(channel, notificationListener);

		return () => {
			socket.off(channel, notificationListener);
		};
	}, [socket, user]);

	return { notifications, unreadCount, setNotifications, setUnreadCount };
};
