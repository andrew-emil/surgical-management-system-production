import { Alert, AlertTitle } from "@mui/material";
import { useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";

import axiosClient from "../../axiosClient";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
} from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";

/** This page is opened from the affiliation details screen with the department in history state. */
interface EditDepartmentLocationState {
	department?: { id: number; name?: string };
}

const EditDepartment = () => {
	const [error, setError] = useState<string | null>(null);
	const [message, setMessage] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const nameRef = useRef<HTMLInputElement | null>(null);
	const location = useLocation();
	const department = (location.state as EditDepartmentLocationState | null)
		?.department;

	const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setLoading(true);
		setError(null);
		setMessage(null);

		try {
			const { data } = await axiosClient.put<{ message?: string }>(
				"departments",
				{ id: department?.id?.toString(), name: nameRef.current?.value ?? "" }
			);
			setMessage(data.message ?? "Department updated");
		} catch (caught) {
			setError(getApiMessage(caught, "The department could not be updated."));
		} finally {
			setLoading(false);
		}
	};

	return (
		<FormContainer>
			<FormCard sx={{ width: "400px", padding: "2rem" }}>
				{error && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{error}
					</Alert>
				)}
				{message && (
					<Alert severity="success" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Success</AlertTitle>
						{message}
					</Alert>
				)}
				<FormTitle>Edit Department</FormTitle>
				<form onSubmit={onSubmit}>
					<FormTextField
						inputRef={nameRef}
						type="text"
						label="Department Name"
						variant="outlined"
						fullWidth
						required
						defaultValue={department?.name ?? ""}
					/>
					<FormButton
						type="submit"
						variant="contained"
						color="primary"
						loading={loading}>
						Edit Department
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default EditDepartment;
