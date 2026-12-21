import { Alert, AlertTitle, Button, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { Link as RouterLink, Navigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

import { resetPassword, type ResetPasswordInput } from "../../api/auth";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTitle,
	PasswordTextField,
} from "../../components/StyledComponents";
import { getApiMessage, isApiError } from "../../types/errors";

export default function ResetPassword() {
	const [searchParams] = useSearchParams();
	// The reset link in the email carries the token and the address; there is no other way for an
	// anonymous visitor to prove the link is theirs.
	const token = searchParams.get("token");
	const email = searchParams.get("email");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [confirmError, setConfirmError] = useState<string | null>(null);

	const reset = useMutation({
		mutationFn: (input: ResetPasswordInput) => resetPassword(input),
	});

	if (!token || !email) {
		return <Navigate to="/login" replace />;
	}

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (password !== confirmPassword) {
			setConfirmError("Passwords do not match");
			return;
		}
		setConfirmError(null);

		reset.mutate({ email, token, newPassword: password });
	};

	const fieldError = (field: string) =>
		isApiError(reset.error) ? reset.error.fieldError(field) : undefined;

	return (
		<FormContainer>
			<FormCard>
				{reset.error && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{getApiMessage(
							reset.error,
							"That reset link is invalid or has expired."
						)}
					</Alert>
				)}
				{reset.isSuccess && (
					<Alert severity="success" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Password updated</AlertTitle>
						Your password was changed and any lockout was cleared. You can sign
						in now.
					</Alert>
				)}

				<FormTitle className="title">Reset Password</FormTitle>
				<form method="post" onSubmit={handleSubmit}>
					<PasswordTextField
						name="password"
						id="password"
						label="Enter New Password"
						variant="standard"
						autoComplete="new-password"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						error={!!fieldError("newPassword")}
						helperText={
							fieldError("newPassword") ??
							"At least 8 characters, with upper and lower case, a digit and a symbol"
						}
						required
					/>
					<PasswordTextField
						name="confirmPassword"
						id="confirmPassword"
						label="Confirm New Password"
						variant="standard"
						autoComplete="new-password"
						value={confirmPassword}
						onChange={(event) => setConfirmPassword(event.target.value)}
						error={!!confirmError}
						helperText={confirmError ?? " "}
						required
					/>
					<FormButton
						type="submit"
						variant="contained"
						className="btn btn-black btn-block"
						loading={reset.isPending}>
						Submit
					</FormButton>
				</form>
				<Typography sx={{ marginTop: "1rem", textAlign: "center" }}>
					<Button variant="contained" component={RouterLink} to="/login">
						Go To Login Page
					</Button>
				</Typography>
			</FormCard>
		</FormContainer>
	);
}
