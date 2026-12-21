import { Alert, AlertTitle, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

import { requestPasswordReset } from "../../api/auth";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
} from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";

/**
 * The API answers the same way for a known and an unknown address, so this page cannot tell the
 * visitor whether an account exists; the copy says "if" for the same reason.
 */
const SENT_MESSAGE =
	"If that address has an account, a password reset link is on its way. The link is valid for 15 minutes.";

export default function ForgotPassword() {
	const [email, setEmail] = useState("");

	const request = useMutation({
		mutationFn: requestPasswordReset,
	});

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		request.mutate(email.trim().toLowerCase());
	};

	return (
		<FormContainer>
			<FormCard>
				{request.error && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{getApiMessage(request.error, "The request could not be sent.")}
					</Alert>
				)}
				{request.isSuccess && (
					<Alert severity="success" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Check your inbox</AlertTitle>
						{SENT_MESSAGE}
					</Alert>
				)}

				<FormTitle className="title">Forgot Password</FormTitle>
				<form onSubmit={handleSubmit}>
					<FormTextField
						type="email"
						name="email"
						id="email"
						label="Enter Your Email"
						variant="standard"
						autoComplete="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						required
					/>
					<FormButton
						type="submit"
						variant="contained"
						className="btn btn-black btn-block"
						loading={request.isPending}
						disabled={!email}>
						Submit
					</FormButton>
				</form>
				<Typography sx={{ marginTop: "1rem", textAlign: "center" }}>
					Back to <Link to="/login">Login</Link> page
				</Typography>
			</FormCard>
		</FormContainer>
	);
}
