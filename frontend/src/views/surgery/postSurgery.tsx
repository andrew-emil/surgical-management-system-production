import { useState, type ChangeEvent, type FormEvent } from "react";
import {
	Alert,
	AlertTitle,
	Box,
	Button,
	Checkbox,
	FormControlLabel,
	MenuItem,
	Skeleton,
	Typography,
} from "@mui/material";
import { Navigate, useLocation } from "react-router-dom";

import axiosClient from "../../axiosClient";
import {
	FormCard,
	FormContainer,
	FormTextField,
} from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";
import { spacingScale } from "../../theme/tokens";

const OUTCOME = {
	SUCCESS: "success",
	FAILURE: "failure",
} as const;

const DISCHARGE_STATUS = {
	under_observation: "UNDER OBSERVATION",
	discharged: "DISCHARGED",
	transferred: "TRANSFERRED",
	deceased: "DECEASED",
} as const;

interface PostSurgeryForm {
	surgeryId: string;
	surgicalTimeMinutes: string;
	outcome: string;
	complications: string;
	dischargeStatus: string;
	caseNotes: string;
}

export default function PostSurgery() {
	const query = new URLSearchParams(useLocation().search);
	// The surgery id is a Guid since the .NET API; Number.parseInt turned it into its leading
	// digits, so every save went to /surgeries/1/outcome and answered 404.
	const id = query.get("id") ?? "";

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [redirect, setRedirect] = useState(false);

	const [formData, setFormData] = useState<PostSurgeryForm>({
		surgeryId: "",
		surgicalTimeMinutes: "",
		outcome: "",
		complications: "",
		dischargeStatus: "",
		caseNotes: "",
	});
	// "No complications" is a statement, not a note: ticking it stores an empty list instead of a
	// free-text "None" that would later read as a complication named None on the charts.
	const [noComplications, setNoComplications] = useState(false);

	const handleChange = (
		event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
	) => {
		const { name, value } = event.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		// POST /api/surgeries/{id}/outcome. The surgery id lives in the path now, and complications
		// are a list; the old payload sent one comma-separated string.
		const payload = {
			surgicalTimeMinutes: Number(formData.surgicalTimeMinutes),
			outcome: formData.outcome || "Success",
			dischargeStatus: formData.dischargeStatus || "Discharged",
			complications: noComplications
				? []
				: formData.complications
					? String(formData.complications)
							.split(",")
							.map((entry) => entry.trim())
							.filter(Boolean)
					: [],
			caseNotes: formData.caseNotes || undefined,
		};

		setLoading(true);
		axiosClient
			.post(`/surgeries/${id}/outcome`, payload)
			.then(() => {
				setRedirect(true);
			})
			.catch((caught: unknown) => {
				setError(getApiMessage(caught, "The outcome could not be saved."));
			})
			.finally(() => {
				setLoading(false);
			});
	};

	if (loading) {
		return <Skeleton variant="rounded" width="100%" height={600} />;
	}

	if (redirect) {
		return <Navigate to="/surgeries" />;
	}

	return (
		<FormContainer sx={{ minHeight: "90vh" }}>
			{error && (
				<Alert severity="error" sx={{ mb: 2 }}>
					<AlertTitle>Error</AlertTitle>
					{error}
				</Alert>
			)}
			<FormCard sx={{ minWidth: "80%", mx: "auto", p: 3 }}>
				<Box
					component="form"
					onSubmit={handleSubmit}
					sx={{ maxWidth: 800, mx: "auto" }}>
					<Typography variant="h6" gutterBottom>
						Add Post-Surgery Info
					</Typography>
					<FormTextField
						fullWidth
						label="Surgical Time (minutes)"
						name="surgicalTimeMinutes"
						type="number"
						value={formData.surgicalTimeMinutes}
						onChange={handleChange}
						required
					/>
					<FormTextField
						select
						fullWidth
						label="Outcome"
						name="outcome"
						value={formData.outcome}
						onChange={handleChange}>
						{Object.entries(OUTCOME).map(([key, value]) => (
							<MenuItem key={key} value={value}>
								{value}
							</MenuItem>
						))}
					</FormTextField>
					<FormControlLabel
						sx={{ display: "block", mb: `${spacingScale.sm}px` }}
						control={
							<Checkbox
								checked={noComplications}
								onChange={(event) => {
									setNoComplications(event.target.checked);
									// The field is the only way a complication gets typed, so it is
									// cleared when the doctor says there were none.
									if (event.target.checked) {
										setFormData((prev) => ({ ...prev, complications: "" }));
									}
								}}
								inputProps={{ "aria-label": "No complications" }}
							/>
						}
						label="No complications"
					/>
					<FormTextField
						fullWidth
						label="Complications"
						name="complications"
						multiline
						rows={3}
						value={formData.complications}
						onChange={handleChange}
						disabled={noComplications}
						helperText={
							noComplications
								? "Saved with no complications recorded."
								: "Separate several with a comma."
						}
						inputProps={{ maxLength: 1000 }}
					/>
					<FormTextField
						select
						fullWidth
						label="Discharge Status"
						name="dischargeStatus"
						value={formData.dischargeStatus}
						onChange={handleChange}>
						{Object.entries(DISCHARGE_STATUS).map(([key, value]) => (
							<MenuItem key={key} value={key}>
								{value}
							</MenuItem>
						))}
					</FormTextField>
					<FormTextField
						fullWidth
						label="Case Notes"
						name="caseNotes"
						multiline
						rows={4}
						value={formData.caseNotes}
						onChange={handleChange}
						inputProps={{ maxLength: 2000 }}
					/>
					<Button
						type="submit"
						variant="contained"
						color="primary"
						sx={{ mt: 2 }}>
						Submit
					</Button>
				</Box>
			</FormCard>
		</FormContainer>
	);
}
