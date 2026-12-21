import {
	Alert,
	AlertTitle,
	FormControl,
	InputLabel,
	MenuItem,
	Select,
	Skeleton,
} from "@mui/material";
import { useEffect, useRef, useState, type FormEvent } from "react";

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

/** The old Node API's affiliation shape. */
interface AffiliationDetail {
	name?: string;
	country?: string;
	city?: string;
	address?: string;
	institution_type?: string;
}

interface EditAffiliationProps {
	affiliationId?: string | null;
}

const EditAffiliation = ({ affiliationId }: EditAffiliationProps = {}) => {
	const [error, setError] = useState<string | null>(null);
	const [message, setMessage] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [affiliation, setAffiliation] = useState<AffiliationDetail | null>(null);
	const [buttonLoading, setButtonLoading] = useState(false);
	const [selectedType, setSelectedType] = useState<string | null>(null);

	const nameRef = useRef<HTMLInputElement | null>(null);
	const countryRef = useRef<HTMLInputElement | null>(null);
	const cityRef = useRef<HTMLInputElement | null>(null);
	const addressRef = useRef<HTMLInputElement | null>(null);

	useEffect(() => {
		let active = true;

		if (!affiliationId) {
			setLoading(false);
			return;
		}

		const fetchAffiliationData = async () => {
			try {
				const { data } = await axiosClient.get<AffiliationDetail>(
					`/affiliation/${affiliationId}`
				);
				if (!active) return;

				setAffiliation(data);
				const match = institutionTypes.find(
					(type) => type.toLowerCase() === data.institution_type?.toLowerCase()
				);
				setSelectedType(match ?? institutionTypes[0]);
			} catch (caught) {
				if (active)
					setError(
						getApiMessage(caught, "The affiliation could not be loaded.")
					);
			} finally {
				if (active) setLoading(false);
			}
		};

		void fetchAffiliationData();

		return () => {
			active = false;
		};
	}, [affiliationId]);

	const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setButtonLoading(true);
		setError(null);
		setMessage(null);

		try {
			const { data } = await axiosClient.patch<{ message?: string }>(
				"affiliation",
				{
					id: affiliationId,
					name: nameRef.current?.value ?? "",
					country: countryRef.current?.value ?? "",
					city: cityRef.current?.value ?? "",
					address: addressRef.current?.value ?? "",
					institution_type: selectedType,
				}
			);
			setMessage(data.message ?? "Affiliation updated");
		} catch (caught) {
			setError(getApiMessage(caught, "The affiliation could not be updated."));
		} finally {
			setButtonLoading(false);
		}
	};

	if (loading) {
		return (
			<FormContainer>
				<Skeleton variant="rounded" height={300} />
			</FormContainer>
		);
	}

	if (!affiliationId || !affiliation) {
		return (
			<FormContainer>
				<Alert severity="info">
					<AlertTitle>No affiliation selected</AlertTitle>
					Open this page from the affiliation list.
				</Alert>
			</FormContainer>
		);
	}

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
				<FormTitle>Edit Affiliation</FormTitle>
				<form onSubmit={onSubmit}>
					<FormTextField
						inputRef={nameRef}
						type="text"
						label="Affiliation Name"
						variant="outlined"
						fullWidth
						required
						defaultValue={affiliation.name ?? ""}
					/>
					<FormTextField
						inputRef={countryRef}
						type="text"
						label="Country"
						variant="outlined"
						fullWidth
						required
						defaultValue={affiliation.country ?? ""}
					/>
					<FormTextField
						inputRef={cityRef}
						type="text"
						label="City"
						variant="outlined"
						fullWidth
						required
						defaultValue={affiliation.city ?? ""}
					/>
					<FormTextField
						inputRef={addressRef}
						type="text"
						label="Address"
						variant="outlined"
						fullWidth
						required
						defaultValue={affiliation.address ?? ""}
					/>
					<FormControl fullWidth sx={{ marginBottom: "1rem" }}>
						<InputLabel id="institution-type-label">
							Institution Type
						</InputLabel>
						<Select
							labelId="institution-type-label"
							id="institution-type"
							value={selectedType ?? institutionTypes[0]}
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
						loading={buttonLoading}>
						Edit Affiliation
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default EditAffiliation;
