import { useState } from "react";
import { useSearchParams } from "react-router";
import { getApiMessage } from "../../types/errors";
import FeedbackForm from "../../components/FeedbackForm";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
} from "../../components/StyledComponents";
import { updateSurgicalRole } from "../../services/apiSurgicalRole";

const EditSurgicalRole = () => {
	const [searchParams] = useSearchParams();
	const roleId = searchParams.get("id");
	const roleName = searchParams.get("name") || "";

	const [name, setName] = useState(roleName);
	const [loading, setLoading] = useState(false);
	const [feedback, setFeedback] = useState({ error: "", message: "" });

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setName(e.target.value);
	};

	const onSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setFeedback({ error: "", message: "" });
		try {
			const response = await updateSurgicalRole({ name }, Number(roleId));
			setFeedback({
				message: ("message" in response && response.message) || "Role updated successfully.",
				error: "",
			});
		} catch (err) {
			setFeedback({
				message: "",
				error: getApiMessage(
					err,
					"An error occurred while updating the surgical role."
				),
			});
		} finally {
			setLoading(false);
		}
	};

	return (
		<FormContainer>
			<FormCard sx={{ width: 400, padding: "2rem" }}>
				<FeedbackForm actionData={feedback} />
				<FormTitle>Edit Surgical Role</FormTitle>
				<form onSubmit={onSubmit}>
					<FormTextField
						value={name}
						onChange={handleInputChange}
						type="text"
						label="Surgical Role Name"
						variant="outlined"
						fullWidth
						required
						margin="normal"
					/>
					<FormButton
						type="submit"
						variant="contained"
						color="primary"
						loading={loading}
						fullWidth
						style={{ marginTop: 16 }}>
						Edit Surgical Role
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default EditSurgicalRole;
