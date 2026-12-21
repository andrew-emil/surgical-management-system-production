import { Box, Typography } from "@mui/material";

interface NotificationProps {
	notification: {
		message?: string;
		datetime?: string;
		read?: boolean;
		type?: string;
		[key: string]: unknown;
	};
}

const Notification = ({ notification }: NotificationProps) => {
	return (
		<Box
			sx={{
				width: "100%",
				whiteSpace: "pre-wrap",
				overflowWrap: "break-word",
				wordBreak: "break-word",
				"& a": {
					color: "primary.main",
					textDecoration: "underline",
					"&:hover": {
						color: "primary.dark",
					},
				},
			}}>
			{(notification.message ?? "").split("\n").map((line: string, index: number) => (
				<Typography
					key={index}
					variant="body1"
					component="div"
					sx={{
						lineHeight: 1.5,
						...(index > 0 && { mt: 1 }),
					}}>
					{line.startsWith("http") ? (
						<a href={line} target="_blank" rel="noopener noreferrer">
							{line}
						</a>
					) : (
						line
					)}
				</Typography>
			))}
		</Box>
	);
};

export default Notification;
