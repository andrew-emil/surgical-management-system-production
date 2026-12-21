import { useState } from "react";
import { useSearchParams } from "react-router";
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

	const handleInputChange = (e) => {
		setName(e.target.value);
	};

	const onSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		setFeedback({ error: "", message: "" });
		try {
			const response = await updateSurgicalRole({ name }, roleId);
			setFeedback({
				message: response.message || "Role updated successfully.",
				error: "",
			});
		} catch (err) {
			setFeedback({
				message: "",
				error:
					err?.response?.data?.message ||
					"An error occurred while updating the surgical role.",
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
