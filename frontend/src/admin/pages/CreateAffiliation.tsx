import { useRef, useState, type FormEvent } from "react";
import {
	Alert,
	AlertTitle,
	FormControl,
	InputLabel,
	MenuItem,
	Select,
} from "@mui/material";

import axiosClient from "../../axiosClient";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
} from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";

const institutionTypes = [
	"Hospital",
	"Clinic",
	"Research Center",
	"University",
	"Medical School",
	"Private Practice",
] as const;

const CreateAffiliation = () => {
	const nameRef = useRef<HTMLInputElement | null>(null);
	const countryRef = useRef<HTMLInputElement | null>(null);
	const cityRef = useRef<HTMLInputElement | null>(null);
	const addressRef = useRef<HTMLInputElement | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [selectedType, setSelectedType] = useState<string>(institutionTypes[0]);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setIsLoading(true);
		setError(null);
		setMessage(null);

		// CreateAffiliationDto: name, institutionType, address, city and country are all required;
		// countryCode and logoUrl are optional. The old payload used snake_case and posted to the
		// singular /affiliation, which does not exist.
		const payload = {
			name: nameRef.current?.value ?? "",
			institutionType: selectedType,
			address: addressRef.current?.value ?? "",
			city: cityRef.current?.value ?? "",
			country: countryRef.current?.value ?? "",
		};

		try {
			const { data } = await axiosClient.post<{ name?: string }>("/affiliations", payload);
			setMessage(`Saved. ${data?.name ?? payload.name} was created.`);
		} catch (caught) {
			setError(getApiMessage(caught, "The affiliation could not be created."));
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<FormContainer>
			<FormCard>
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
				<FormTitle>Add Affiliation</FormTitle>
				<form onSubmit={submit}>
					<FormTextField
						inputRef={nameRef}
						type="text"
						label="Affiliation Name"
						variant="outlined"
						fullWidth
						required
					/>
					<FormTextField
						inputRef={countryRef}
						type="text"
						label="Country"
						variant="outlined"
						fullWidth
						required
					/>
					<FormTextField
						inputRef={cityRef}
						type="text"
						label="City"
						variant="outlined"
						fullWidth
						required
					/>
					<FormTextField
						inputRef={addressRef}
						type="text"
						label="Address"
						variant="outlined"
						fullWidth
						required
					/>
					<FormControl fullWidth sx={{ marginBottom: "1rem" }}>
						<InputLabel id="institution-type-label">
							Institution Type
						</InputLabel>
						<Select
							labelId="institution-type-label"
							id="institution-type"
							value={selectedType}
							label="Institution Type"
							onChange={(event) => setSelectedType(event.target.value)}
							required>
							{institutionTypes.map((type) => (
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
						Create Affiliation
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default CreateAffiliation;
