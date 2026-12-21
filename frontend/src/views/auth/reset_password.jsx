import { Button } from "@mui/material";
import { useState } from "react";
import {
	Form,
	Link as RouterLink,
	useActionData,
	useNavigate,
	useNavigation,
	useSearchParams,
} from "react-router";
import FeedbackForm from "../../components/FeedbackForm";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTitle,
	PasswordTextField,
} from "../../components/StyledComponents";

export default function ResetPassword() {
	const [searchParams] = useSearchParams();
	const token = searchParams.get("token");
	const [isLoading] = useState(state === "submitting" || state === "loading");

	const actionData = useActionData();
	const { state } = useNavigation();
	const navigate = useNavigate;

	if (!token) {
		navigate("/not-found");
	}

	return (
		<FormContainer>
			<FormCard>
				<FeedbackForm actionData={actionData} />

				<FormTitle className="title">Reset Password</FormTitle>
				<Form method="post">
					<PasswordTextField
						type="password"
						name="password"
						id="standard-basic"
						label="Enter New Password"
						variant="standard"
						required
					/>
					<PasswordTextField
						type="password"
						name="confirm_password"
						id="standard-basic"
						label="Confirm New Password"
						variant="standard"
						required
					/>
					<FormButton
						type="submit"
						variant="contained"
						className="btn btn-black btn-block"
						loading={isLoading}>
						Submit
					</FormButton>
				</Form>
				<Button variant="contained" component={RouterLink} to="/login">
					Go To Login Page
				</Button>
			</FormCard>
		</FormContainer>
	);
}
