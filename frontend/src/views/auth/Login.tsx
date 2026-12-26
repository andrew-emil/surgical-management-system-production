import { Alert, AlertTitle, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

import { login, type LoginInput } from "../../api/auth";
import DarkModeButton from "../../components/darkmodeButton";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
	PasswordTextField,
} from "../../components/StyledComponents";
import { getApiMessage, isApiError } from "../../types/errors";

/**
 * Copy from the agreed plan: the API deliberately answers a wrong password, an unknown address
 * and a locked account the same way, so the page names the lockout as a possibility instead of
 * confirming one. Reset password is the way back in while an account is locked.
 */
const LOCKOUT_HINT =
	"Those details did not match. If you have tried several times, the account is locked for an hour. You can reset your password to get back in now.";

export default function Login() {
	const navigate = useNavigate();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");

	const signIn = useMutation({
		mutationFn: (input: LoginInput) => login(input),
		// The email travels in history state, not the query string: it is a personal identifier and
		// the old ?email= link leaked it into the address bar and the referrer.
		onSuccess: () => navigate("/otp", { state: { email: email.trim() } }),
	});

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		signIn.mutate({ email: email.trim(), password });
	};

	const error = signIn.error;
	const showLockoutHint = isApiError(error) && error.status === 401;

	return (
		<FormContainer sx={{ display: "flex", flexDirection: "column" }}>
			<FormCard>
				{error && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Sign-in failed</AlertTitle>
						{getApiMessage(error, "Something went wrong. Try again.")}
						{showLockoutHint && (
							<Typography variant="body2" sx={{ marginTop: "0.5rem" }}>
								{LOCKOUT_HINT}
							</Typography>
						)}
					</Alert>
				)}

				<FormTitle className="title">Login To Your Account</FormTitle>
				<form method="post" className="account-form" onSubmit={handleSubmit}>
					<FormTextField
						type="email"
						name="email"
						id="email"
						label="Email"
						variant="standard"
						autoComplete="username"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						required
					/>
					<PasswordTextField
						name="password"
						id="password"
						label="Password"
						variant="standard"
						autoComplete="current-password"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						required
					/>
					<FormButton
						type="submit"
						variant="contained"
						className="btn btn-black btn-block"
						loading={signIn.isPending}>
						Login
					</FormButton>
					<br />
					<Typography sx={{ textAlign: "center", marginTop: "1rem" }}>
						<Link to="/forgot-password">Forgot Password?</Link>
					</Typography>
					<Typography
						variant="body2"
						sx={{ marginTop: "1rem", textAlign: "center" }}
						className="message">
						Not Registered? <Link to="/register">Create a new account</Link>
					</Typography>
				</form>
			</FormCard>
			<DarkModeButton />
		</FormContainer>
	);
}
