import { useRef, useState } from "react";
import {
	FormCard,
	FormContainer,
	FormTextField,
	FormButton,
	FormTitle,
} from "../../components/StyledComponents";
import {
	Alert,
	AlertTitle,
	MenuItem,
	InputLabel,
	Select,
	FormControl
} from "@mui/material";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";
import { useLocation } from "react-router";

const category = {
	PS: "supervised",
	AS: "assistance",
	PI: "independent",
	O: "observation",
};

const EditProcedureType = () => {
	const location = useLocation();
	const { procedure } = (location.state ?? {}) as {
		procedure: { id: string | number; category?: string; name?: string };
	};

	const nameRef = useRef<HTMLInputElement>(null);
	const [err, setErr] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [msg, setMsg] = useState<string | null>(null);
	const [selectedType, setSelectedType] = useState<string>(
		category[`${procedure.category}` as keyof typeof category] ?? Object.values(category)[0]
	);

	const handleChange = (event: { target: { value: string } }) => {
		setSelectedType(event.target.value);
	};

	const submit = async (ev: React.FormEvent) => {
		ev.preventDefault();
		setIsLoading(true);
		setErr(null);
		setMsg(null);
		const payload = {
			name: nameRef.current?.value ?? "",
			category: selectedType,
		};

		try {
			const response = await axiosClient.put(
				`/procedure-types/${procedure.id}`,
				payload,
				{
					withCredentials: true,
				}
			);

			const { data } = response;
			setMsg(data.message);
		} catch (error) {
			console.error(error);
			setErr(getApiMessage(error, "Error updating procedure type"));
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<FormContainer>
			<FormCard>
				{err && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{err}
					</Alert>
				)}
				{msg && (
					<Alert severity="success" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Success</AlertTitle>
						{msg}
					</Alert>
				)}
				<FormTitle>Edit Procedure Type</FormTitle>
				<form onSubmit={submit}>
					<FormTextField
						inputRef={nameRef}
						type="text"
						label="Procedure Name"
						variant="outlined"
						fullWidth
						required
						defaultValue={procedure.name}
					/>
					<FormControl fullWidth sx={{ marginBottom: "1rem" }}>
						<InputLabel id="institution-type-label">
							Procedure Category
						</InputLabel>
						<Select
							labelId="institution-type-label"
							id="institution-type"
							value={selectedType}
							label="Procedure Category"
							onChange={handleChange}
							defaultValue={selectedType}
							required>
							{Object.values(category).map((type) => (
								<MenuItem key={type} value={type}>
									{type}
								</MenuItem>
							))}
						</Select>
					</FormControl>
					<FormButton
						type="submit"
						variant="contained"
						color="primary"
						loading={isLoading}>
						Edit Procedure Type
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default EditProcedureType;
