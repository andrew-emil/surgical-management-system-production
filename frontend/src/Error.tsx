import { Container, Typography } from "@mui/material";
import { useRouteError } from "react-router-dom";

export default function Error() {
	const error = useRouteError() as Error & { data?: unknown };

	return (
		<main>
		<Container
			sx={{
				position: "absolute",
				top: "50%",
				left: "50%",
				transform: "translate(-50%, -50%)",
				display: "flex",
				width: "auto",
			}}>
			<Typography
				component="h1"
				variant="h4"
				sx={{
					marginBottom: "1rem",
					color: "error.main",
				}}>
				{error?.message || "Unexpected error"}
			</Typography>
		</Container>
		</main>
	);
}
