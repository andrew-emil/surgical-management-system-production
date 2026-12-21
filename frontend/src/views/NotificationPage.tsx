import { Circle } from "@mui/icons-material";
import { Box, Container, List, ListItem } from "@mui/material";
import { useNavigate } from "react-router-dom";

import { markNotificationAsRead } from "../api/notifications";
import { useNotifications } from "../hooks/useNotifications";
import { checkNotificationType } from "../utils/checkNotificationType";
import Notification from "./../components/Notification";

/**
 * The list itself comes from the hook (React Query for the first page, SignalR for new ones), so
 * this page only renders and marks things read.
 */
const NotificationPage = () => {
	const { notifications, unreadCount, setNotifications, setUnreadCount } =
		useNotifications();
	const navigate = useNavigate();

	const markAsRead = async (notificationId: string, type?: string) => {
		try {
			await markNotificationAsRead(notificationId);

			setNotifications((prev) =>
				prev.map((notification) =>
					notification.id === notificationId
						? { ...notification, read: true }
						: notification
				)
			);
			if (unreadCount > 0) {
				setUnreadCount((prev) => prev - 1);
			}

			const navigatePath = checkNotificationType(type);
			if (navigatePath) navigate(navigatePath);
		} catch {
			// A notification that could not be marked read stays unread; the next load retries.
		}
	};

	return (
		<Container>
			<List
				sx={{
					boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.1)",
					borderRadius: "8px",
					width: "100%",
					margin: 0,
					padding: 0,
				}}>
				{notifications.map((notification) => (
					<ListItem
						key={notification.id}
						sx={{
							borderBottom: "1px solid", borderColor: "divider",
							"&:last-child": {
								borderBottom: "none",
							},
							padding: "1rem",
							alignItems: "flex-start",
							cursor: "pointer",
						}}
						onClick={() => void markAsRead(notification.id, notification.type)}>
						<Box
							sx={{
								width: "100%",
								display: "flex",
								gap: "0.75rem",
								alignItems: "flex-start",
							}}>
							{!notification.read && (
								<Circle
									sx={{
										color: "primary.main",
										fontSize: "10px",
										mt: "4px",
										flexShrink: 0,
									}}
								/>
							)}
							<Box
								sx={{
									flexGrow: 1,
									display: "flex",
									flexDirection: "column",
									gap: "0.5rem",
								}}>
								<Notification notification={notification} />
							</Box>
						</Box>
					</ListItem>
				))}
				{notifications.length === 0 && (
					<ListItem
						sx={{
							display: "flex",
							justifyContent: "center",
							color: "text.secondary",
							py: 3,
						}}>
						No new notifications
					</ListItem>
				)}
			</List>
		</Container>
	);
};

export default NotificationPage;
