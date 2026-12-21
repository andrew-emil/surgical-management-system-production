import { Alert, AlertTitle } from "@mui/material";

import type { ActionData } from "../utils/getFieldError";

export default function FeedbackForm({
	actionData,
}: {
	actionData?: ActionData | null;
}) {
	return (
		<>
			{actionData && actionData.error && (
				<Alert severity="error" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Error</AlertTitle>
					{typeof actionData.error === "string" ? actionData.error : "Something went wrong"}
				</Alert>
			)}
			{actionData && actionData.message && (
				<Alert severity="success" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Success</AlertTitle>
					{typeof actionData.message === "string" ? actionData.message : "Done"}
				</Alert>
			)}
		</>
	);
}

