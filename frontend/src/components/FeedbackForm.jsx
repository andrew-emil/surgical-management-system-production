import { Alert, AlertTitle } from "@mui/material";
import PropTypes from "prop-types";

export default function FeedbackForm({ actionData }) {
	return (
		<>
			{actionData && actionData.error && (
				<Alert severity="error" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Error</AlertTitle>
					{actionData.error}
				</Alert>
			)}
			{actionData && actionData.message && (
				<Alert severity="success" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Success</AlertTitle>
					{actionData.message}
				</Alert>
			)}
		</>
	);
}

FeedbackForm.propTypes = {
	actionData: PropTypes.shape({
		message: PropTypes.string,
		error: PropTypes.string,
	}).isRequired,
};
