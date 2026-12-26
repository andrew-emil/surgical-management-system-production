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

const AddDepartment = () => {
	const [error, setError] = useState<string | null>(null);
	const [message, setMessage] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const nameRef = useRef<HTMLInputElement | null>(null);
	const location = useLocation();
	const affiliationId = new URLSearchParams(location.search).get("id");

	const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setLoading(true);
		setError(null);
		setMessage(null);

		try {
			const { data } = await axiosClient.post<{ message?: string }>(
				"departments",
				{ affiliationId, name: nameRef.current?.value ?? "" }
			);
			setMessage(data.message ?? "Department added");
		} catch (caught) {
			setError(getApiMessage(caught, "The department could not be added."));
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
				<FormTitle>Add New Department</FormTitle>
				<form onSubmit={onSubmit}>
					<FormTextField
						inputRef={nameRef}
						type="text"
						label="Department Name"
						variant="outlined"
						fullWidth
						required
					/>
					<FormButton
						type="submit"
						variant="contained"
						color="primary"
						loading={loading}>
						Add Department
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default AddDepartment;
