import { useRef, useState } from "react";
import FeedbackForm from "../../components/FeedbackForm";
import { addSurgicalRole } from "../../services/apiSurgicalRole";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
} from "../../components/StyledComponents";

const AddSurgicalRole = () => {
	const nameRef = useRef<HTMLInputElement>(null);
	const [feedback, setFeedback] = useState({ message: "", error: "" });
	const [isLoading, setIsLoading] = useState(false);

	const submit = async (ev: React.FormEvent) => {
		ev.preventDefault();
		setIsLoading(true);
		setFeedback({ message: "", error: "" });
		const payload = {
			name: nameRef.current?.value ?? "",
		};

		const response = await addSurgicalRole(payload);
		if ("error" in response) {
			setFeedback({ message: "", error: response.error });
			setIsLoading(false);
			return;
		}
		setFeedback({ message: response.message, error: "" });
		setIsLoading(false);
	};

	return (
		<FormContainer>
			<FormCard>
				<FeedbackForm actionData={feedback} />
				<FormTitle>Add Surgical Role</FormTitle>
				<form onSubmit={submit}>
					<FormTextField
						inputRef={nameRef}
						type="text"
						label="Surgical role Name"
						variant="outlined"
						fullWidth
						required
					/>

					<FormButton
						type="submit"
						variant="contained"
						color="primary"
						loading={isLoading}>
						Add Surgical Role
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default AddSurgicalRole;
