import { Circle } from "@mui/icons-material";
import { Box, Container, List, ListItem, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

import { markNotificationAsRead } from "../api/notifications";
import { useNotifications } from "../hooks/useNotifications";
import { checkNotificationType } from "../utils/checkNotificationType";
import Notification from "./../components/Notification";
import { PageHeader } from "../components/layout/PageHeader";
import { radii, spacingScale, typeScale } from "../theme/tokens";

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
			<PageHeader
				title="Notifications"
				subtitle={
					unreadCount > 0
						? `${unreadCount} unread`
						: "Everything here has been read."
				}
			/>
			{notifications.length === 0 && (
				<Box sx={{ py: `${spacingScale.xxl}px`, textAlign: "center" }}>
					<Typography sx={{ ...typeScale.subtitle }}>Nothing to catch up on</Typography>
					<Typography sx={{ ...typeScale.body, color: "text.secondary", mt: 1 }}>
						Updates about your cases will appear here.
					</Typography>
				</Box>
			)}
			<List
				sx={{
					backgroundColor: "background.paper",
					boxShadow: "0 1px 2px rgba(13, 27, 25, 0.04), 0 12px 32px -20px rgba(13, 27, 25, 0.28)",
					borderRadius: `${radii.lg}px`,
					width: "100%",
					margin: 0,
					padding: 0,
					overflow: "hidden",
				}}>
				{notifications.map((notification) => (
					<ListItem
						key={notification.id}
						sx={{
							borderBottom: "1px solid",
							borderColor: "divider",
							"&:last-child": {
								borderBottom: "none",
							},
							padding: `${spacingScale.md}px`,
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
