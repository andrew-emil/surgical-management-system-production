import { Alert, Typography } from "@mui/material";
import { useEffect, useState, type FormEvent } from "react";
import { useReducedMotion } from "motion/react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

import { verifyOtp, type VerifyInput } from "../../api/auth";
import OTPInput from "../../components/OTPInput";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTitle,
	StyledImg,
} from "../../components/StyledComponents";
import { useStateContext } from "../../context/contextprovider";
import { getApiMessage } from "../../types/errors";

interface OtpLocationState {
	email?: string;
}

export default function Otp() {
	const navigate = useNavigate();
	const location = useLocation();
	const { signIn } = useStateContext();
	const [otp, setOtp] = useState("");

	// Carried in history state by the login and register pages, so a reload keeps it and the
	// address never appears in the URL.
	const email = (location.state as OtpLocationState | null)?.email ?? null;

	const prefersReduced = useReducedMotion();
	// The user the code belongs to, held until the success state has been seen. Signing in is what
	// takes the guest layout away, so the session is established at the end of the animation rather
	// than the start - otherwise the redirect fires before the check mark is visible.
	const [verifiedUser, setVerifiedUser] = useState<Awaited<ReturnType<typeof verifyOtp>> | null>(null);
	const verified = verifiedUser !== null;

	const verify = useMutation({
		mutationFn: (input: VerifyInput) => verifyOtp(input),
		onSuccess: (user) => setVerifiedUser(user),
	});

	useEffect(() => {
		if (!verifiedUser) return;
		const timer = setTimeout(
			() => {
				signIn(verifiedUser);
				navigate("/home", { replace: true });
			},
			prefersReduced ? 250 : 900
		);
		return () => clearTimeout(timer);
	}, [verifiedUser, prefersReduced, navigate, signIn]);

	if (!email) {
		return <Navigate to="/login" replace />;
	}

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		verify.mutate({ email, code: otp });
	};

	return (
		<FormContainer>
			<FormCard
				sx={{
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					padding: "3rem",
					width: "28rem",
				}}>
				<StyledImg sx={{ marginTop: "2rem" }} src="/images/Otp_Icon.svg" alt="" />
				<FormTitle>Verification Code</FormTitle>
				<Typography
					variant="body2"
					className="message"
					sx={{ textAlign: "center", marginBottom: "1rem" }}>
					We sent a verification code to {email}. Enter the code to finish
					signing in.
				</Typography>
				{verify.isError && (
					// The error sentence itself lives on the field, tied to it for assistive tech.
					// This only says what the field cannot: what repeated failures cost and how to
					// get a fresh code.
					<Alert severity="warning" sx={{ width: "100%", marginBottom: "1rem" }}>
						Repeated wrong codes lock the account for an hour. You can request a new code
						from the sign-in screen.
					</Alert>
				)}
				<form onSubmit={handleSubmit}>
					<OTPInput
						value={otp}
						onChange={setOtp}
						autoFocus
						disabled={verify.isPending || verified}
						status={verify.isError ? "error" : verified ? "success" : "idle"}
						errorMessage={
							verify.isError
								? getApiMessage(verify.error, "That code could not be checked.")
								: null
						}
						onComplete={(code) => {
							// The sixth digit verifies on its own; the button below stays for landing
							// on this screen with a code already in the field.
							if (!verify.isPending) verify.mutate({ email, code });
						}}
					/>
					<FormButton
						type="submit"
						variant="contained"
						className="btn btn-black btn-block"
						sx={{ width: "100%", marginTop: "1rem", marginBottom: "1rem" }}
						loading={verify.isPending}
						disabled={otp.length < 6 || verified}>
						Submit
					</FormButton>
				</form>
				<Typography variant="body2">
					<Link to="/login">Back to sign in</Link>
				</Typography>
			</FormCard>
		</FormContainer>
	);
}
