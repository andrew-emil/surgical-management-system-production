import { Typography } from "@mui/material";
import { useEffect, useState } from "react";
import {
	Form,
	Link,
	useActionData,
	useNavigate,
	useNavigation,
} from "react-router";
import DarkModeButton from "../../components/darkmodeButton";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
	PasswordTextField,
} from "../../components/StyledComponents";
import FeedbackForm from './../../components/FeedbackForm';

export default function Login() {
	const actionData = useActionData();
	const navigate = useNavigation();
	const nav = useNavigate();
	const [isLoading] = useState(navigate.state === "loading");

	useEffect(() => {
		if (actionData && actionData.success) {
			nav(`/otp?email=${actionData.email}`);
		}
	}, [actionData, nav]);

	return (
		<FormContainer sx={{ display: "flex", flexDirection: "column" }}>
			<FormCard>
				<FeedbackForm actionData={actionData} />

				<FormTitle className="title">Login To Your Account</FormTitle>
				<Form method="post" className="account-form">
					<FormTextField
						type="email"
						name="email"
						id="standard-basic"
						label="Email"
						variant="standard"
						required
					/>
					<PasswordTextField
						type="password"
						name="password"
						id="standard-basic"
						label="Password"
						variant="standard"
						required
					/>
					<FormButton
						type="submit"
						variant="contained"
						className="btn btn-black btn-block"
						loading={isLoading}>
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
				</Form>
			</FormCard>
			<DarkModeButton></DarkModeButton>
		</FormContainer>
	);
}
