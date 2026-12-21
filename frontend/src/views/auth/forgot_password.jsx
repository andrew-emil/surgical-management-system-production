import { Alert, AlertTitle, Typography } from "@mui/material";
import { useRef, useState } from "react";
import { Link } from "react-router";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
} from "../../components/StyledComponents";
import { forgetPassword } from "../../services/apiUser";

export default function ForgoPassword() {
	const emailRef = useRef();
	const [message, setMessage] = useState();
	const [err, setErr] = useState(null);
	const [isLoading, setIsLoading] = useState(false);

	async function submit(ev) {
		ev.preventDefault();
		setIsLoading(true);

		const result = await forgetPassword(emailRef.current.value);

		if (result.error) {
			setErr(result.error);
			return;
		}
		setMessage(result.message);
		setIsLoading(false);
	}

	return (
		<FormContainer>
			<FormCard>
				{err && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{err}
					</Alert>
				)}
				{message && (
					<Alert severity="success" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Success</AlertTitle>
						{message}
					</Alert>
				)}

				<FormTitle className="title">Forgot Password</FormTitle>
				<form onSubmit={submit}>
					<FormTextField
						inputRef={emailRef}
						type="email"
						name=""
						id="standard-basic"
						label="Enter Your Email"
						variant="standard"
						required
					/>
					<FormButton
						type="submit"
						variant="contained"
						className="btn btn-black btn-block"
						loading={isLoading}
						disabled={!emailRef.current.value}>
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
