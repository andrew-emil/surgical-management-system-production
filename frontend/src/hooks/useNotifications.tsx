import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { fetchNotifications } from "../api/notifications";
import { queryKeys } from "../api/queryClient";
import { useStateContext } from "../context/contextprovider";
import { onNotificationReceived } from "../realtime/notificationConnection";
import type { NotificationItem } from "../types/notifications";

export type { NotificationItem };

/**
 * The notification list: React Query loads the first page, SignalR pushes new ones in. One hook,
 * so the drawer and the notifications page cannot end up with two different lists.
 */
export const useNotifications = () => {
	const { isAuthenticated } = useStateContext();
	const [notifications, setNotifications] = useState<NotificationItem[]>([]);
	const [unreadCount, setUnreadCount] = useState(0);

	const query = useQuery({
		queryKey: queryKeys.notifications,
		queryFn: fetchNotifications,
		enabled: isAuthenticated,
	});

	useEffect(() => {
		if (!query.data) return;
		setNotifications(query.data.notifications);
		setUnreadCount(query.data.unreadCount);
	}, [query.data]);

	useEffect(() => {
		if (!isAuthenticated) return;

		return onNotificationReceived((notification) => {
			setNotifications((prev) => [notification, ...prev]);
			setUnreadCount((prev) => prev + 1);
		});
	}, [isAuthenticated]);

	return { notifications, unreadCount, setNotifications, setUnreadCount };
};
