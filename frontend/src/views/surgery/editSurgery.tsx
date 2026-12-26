import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
	Alert,
	AlertTitle,
	Box,
	Button,
	FormControl,
	Grid2,
	InputLabel,
	MenuItem,
	Paper,
	Select,
	Skeleton,
	TextField,
	Typography,
} from "@mui/material";

import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** A row from one of the lookup endpoints (affiliations, departments, procedure types). */
interface LookupRow {
	id: number;
	name?: string;
}

/** GET /api/surgeries/{id}/form: everything this screen edits, in one round trip. */
interface SurgeryFormDto {
	id: string;
	title: string;
	affiliationId: number;
	departmentId: number;
	procedureTypeId: number;
	leadSurgeonId: string;
	scheduledStartAt: string;
	scheduledEndAt: string;
	totalSlots: number;
	cptCode: string;
	icdCode: string;
	estimatedBloodLossMl: number | null;
	bloodProductsUsed: string | null;
	patientReferenceCode: string | null;
	patientBmi: number | null;
	patientComorbidities: string[];
	primaryDiagnosis: string | null;
	equipment: Array<{ surgicalEquipmentId: number; name: string; quantity: number }>;
	rowVersion: number;
}

/** The parts of GET /api/surgeries/{id} this screen shows read-only: names, status, team. */
interface SurgeryDetailDto {
	status: string;
	affiliationName: string;
	departmentName: string;
	procedureTypeName: string;
	leadSurgeonName: string;
	team: Array<{
		id: string;
		doctorId: string;
		doctorName: string;
		surgicalRoleName: string;
		participationStatus: string;
		joinedAt: string;
	}>;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** An ISO instant as the local calendar date the pickers show. */
const toDateInput = (iso: string) => {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** An ISO instant as the local wall-clock time the pickers show. */
const toTimeInput = (iso: string) => {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export default function EditSurgery() {
	const query = new URLSearchParams(useLocation().search);
	const id = query.get("id") ?? "";

	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [redirect, setRedirect] = useState(false);
	const [form, setForm] = useState<SurgeryFormDto | null>(null);
	const [detail, setDetail] = useState<SurgeryDetailDto | null>(null);
	const [affiliationData, setAffiliationData] = useState<LookupRow[]>([]);
	const [departmentData, setDepartmentData] = useState<LookupRow[]>([]);

	// The picker values, held apart from the loaded form so a half-edited screen never writes
	// through to the object the form was read into.
	const [affiliation, setAffiliation] = useState<number | "">("");
	const [department, setDepartment] = useState<number | "">("");
	const [date, setDate] = useState("");
	const [time, setTime] = useState("");
	const [endTime, setEndTime] = useState("");
	const [title, setTitle] = useState("");
	const [diagnosis, setDiagnosis] = useState("");
	const [cpt, setCpt] = useState("");
	const [icd, setIcd] = useState("");
	const [comorbidities, setComorbidities] = useState("");
	const [bmi, setBmi] = useState("");
	const [totalSlots, setTotalSlots] = useState("1");

	useEffect(() => {
		if (!id) {
			setLoading(false);
			setError("No surgery selected.");
			return;
		}

		let active = true;
		setLoading(true);

		axiosClient
			.get<SurgeryFormDto>(`/surgeries/${id}/form`, { withCredentials: true })
			.then(({ data }) => {
				if (!active) return;
				setForm(data);
				setTitle(data.title ?? "");
				setAffiliation(data.affiliationId ?? "");
				setDepartment(data.departmentId ?? "");
				setDate(toDateInput(data.scheduledStartAt));
				setTime(toTimeInput(data.scheduledStartAt));
				setEndTime(toTimeInput(data.scheduledEndAt));
				setDiagnosis(data.primaryDiagnosis ?? "");
				setCpt(data.cptCode ?? "");
				setIcd(data.icdCode ?? "");
				setComorbidities((data.patientComorbidities ?? []).join(", "));
				setBmi(data.patientBmi === null || data.patientBmi === undefined ? "" : String(data.patientBmi));
				setTotalSlots(String(data.totalSlots ?? 1));
				setError(null);
			})
			.catch((caught: unknown) => {
				if (active) setError(getApiMessage(caught, "The surgery could not be loaded."));
			})
			.finally(() => {
				if (active) setLoading(false);
			});

		return () => {
			active = false;
		};
	}, [id]);

	// Names, status and the team are read-only on this screen and come from the details endpoint.
	useEffect(() => {
		if (!id) return;
		let active = true;

		axiosClient
			.get<SurgeryDetailDto>(`/surgeries/${id}`, { withCredentials: true })
			.then(({ data }) => {
				if (active) setDetail(data);
			})
			.catch(() => {
				if (active) setDetail(null);
			});

		return () => {
			active = false;
		};
	}, [id]);

	useEffect(() => {
		let active = true;

		axiosClient
			.get("/affiliations", { withCredentials: true })
			.then(({ data }) => {
				if (!active) return;
				setAffiliationData(Array.isArray(data) ? data : (data.affiliations ?? []));
			})
			.catch(() => {
				if (active) setAffiliationData([]);
			});

		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		if (affiliation === "") {
			setDepartmentData([]);
			return;
		}

		let active = true;

		// GET /departments/{id} answers with one department; the list for an affiliation is
		// GET /departments/affiliation/{affiliationId}.
		axiosClient
			.get(`/departments/affiliation/${affiliation}`, { withCredentials: true })
			.then(({ data }) => {
				if (active) setDepartmentData(Array.isArray(data) ? data : []);
			})
			.catch(() => {
				if (active) setDepartmentData([]);
			});

		return () => {
			active = false;
		};
	}, [affiliation]);

	const handleSubmit = () => {
		if (!form) return;

		const startAt = new Date(`${date}T${time}:00`);
		const endAt = new Date(`${date}T${endTime}:00`);

		if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
			setError("A start date, start time and end time are required.");
			return;
		}

		const body = {
			title,
			affiliationId: Number(affiliation),
			departmentId: Number(department),
			procedureTypeId: form.procedureTypeId,
			leadSurgeonId: form.leadSurgeonId,
			scheduledStartAt: startAt.toISOString(),
			scheduledEndAt: endAt.toISOString(),
			totalSlots: Number(totalSlots) || 1,
			cptCode: cpt,
			icdCode: icd,
			estimatedBloodLossMl: form.estimatedBloodLossMl,
			bloodProductsUsed: form.bloodProductsUsed,
			patientReferenceCode: form.patientReferenceCode,
			patientBmi: bmi ? Number(bmi) : null,
			patientComorbidities: comorbidities
				.split(",")
				.map((entry) => entry.trim())
				.filter((entry) => entry.length > 0),
			primaryDiagnosis: diagnosis || null,
			// Equipment is not edited on this screen; the whole set goes back unchanged.
			equipment: (form.equipment ?? []).map((entry) => ({
				surgicalEquipmentId: entry.surgicalEquipmentId,
				quantity: entry.quantity,
			})),
			// The xmin the form was read with: a stale value is a 409, never a silent overwrite.
			rowVersion: form.rowVersion,
		};

		setSaving(true);
		setError(null);
		axiosClient
			.put(`/surgeries/${id}`, body, { withCredentials: true })
			.then(() => {
				setRedirect(true);
			})
			.catch((caught: unknown) => {
				setError(getApiMessage(caught, "The surgery could not be saved."));
			})
			.finally(() => {
				setSaving(false);
			});
	};

	if (loading) {
		return <Skeleton variant="rounded" width="100%" height={600} />;
	}

	if (redirect) {
		return <Navigate to="/surgeries" />;
	}

	return (
		<Paper sx={{ p: 4 }}>
			<Typography variant="h5" gutterBottom>
				Surgery Form
			</Typography>

			{error && (
				<Alert severity="error" sx={{ mb: 2 }}>
					<AlertTitle>Error</AlertTitle>
					{error}
				</Alert>
			)}

			{!form ? (
				<Typography variant="body2" color="textSecondary">
					The surgery could not be loaded.
				</Typography>
			) : (
				<>
					<Grid2 container spacing={2}>
						<Grid2 size={6}>
							<TextField
								label="Surgery Name"
								fullWidth
								variant="standard"
								value={title}
								onChange={(event) => setTitle(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<FormControl variant="standard" sx={{ minWidth: "100%" }}>
								<InputLabel id="affiliation-select-label">Affiliations</InputLabel>
								<Select<number | "">
									labelId="affiliation-select-label"
									id="affiliation-select"
									value={affiliation}
									onChange={(event) => {
										setAffiliation(event.target.value as number | "");
										setDepartment("");
									}}
									label="Affiliation">
									<MenuItem value="" disabled>
										<em>Select Affiliation</em>
									</MenuItem>
									{affiliationData.map((entry) => (
										<MenuItem key={entry.id} value={entry.id}>
											{entry.name}
										</MenuItem>
									))}
								</Select>
							</FormControl>
						</Grid2>
						<Grid2 size={6}>
							<FormControl variant="standard" sx={{ minWidth: "100%" }}>
								<InputLabel id="department-select-label">Departments</InputLabel>
								<Select<number | "">
									labelId="department-select-label"
									id="department-select"
									value={department}
									onChange={(event) => setDepartment(event.target.value as number | "")}
									label="Department">
									<MenuItem value="" disabled>
										<em>Select Department</em>
									</MenuItem>
									{departmentData.map((entry) => (
										<MenuItem key={entry.id} value={entry.id}>
											{entry.name}
										</MenuItem>
									))}
								</Select>
							</FormControl>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="Lead Surgeon"
								type="text"
								variant="standard"
								fullWidth
								value={detail?.leadSurgeonName ?? ""}
								disabled
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="Date"
								type="date"
								variant="standard"
								fullWidth
								slotProps={{ inputLabel: { shrink: true } }}
								value={date}
								onChange={(event) => setDate(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="Time"
								type="time"
								fullWidth
								variant="standard"
								slotProps={{ inputLabel: { shrink: true } }}
								value={time}
								onChange={(event) => setTime(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="Estimated End Time"
								type="time"
								fullWidth
								variant="standard"
								slotProps={{ inputLabel: { shrink: true } }}
								value={endTime}
								onChange={(event) => setEndTime(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="Total Slots"
								type="number"
								fullWidth
								variant="standard"
								value={totalSlots}
								onChange={(event) => setTotalSlots(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							{/* The status is not part of the update payload: a surgery completes by
							    recording its outcome, and that lives on the details screen. */}
							<TextField
								label="Status"
								type="text"
								variant="standard"
								fullWidth
								value={detail?.status ?? ""}
								helperText="Status changes through the outcome on the details screen."
								disabled
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="Procedure Type"
								type="text"
								variant="standard"
								fullWidth
								value={detail?.procedureTypeName ?? ""}
								disabled
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="Diagnosis"
								fullWidth
								variant="standard"
								value={diagnosis}
								onChange={(event) => setDiagnosis(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="CPT Code"
								fullWidth
								variant="standard"
								value={cpt}
								onChange={(event) => setCpt(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="ICD Code"
								variant="standard"
								fullWidth
								value={icd}
								onChange={(event) => setIcd(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="comorbidity"
								variant="standard"
								fullWidth
								value={comorbidities}
								onChange={(event) => setComorbidities(event.target.value)}
							/>
						</Grid2>
						<Grid2 size={6}>
							<TextField
								label="bmi"
								variant="standard"
								fullWidth
								value={bmi}
								onChange={(event) => setBmi(event.target.value)}
							/>
						</Grid2>
					</Grid2>

					<Box mt={4}>
						<Typography variant="h6" gutterBottom>
							Surgical Team
						</Typography>
						{(detail?.team ?? []).length > 0 ? (
							(detail?.team ?? []).map((teamMember) => (
								<Box
									key={teamMember.id}
									sx={{
										width: "100%",
										display: "flex",
										flexDirection: "row",
										gap: "1rem",
									}}>
									<TextField
										label="Name"
										fullWidth
										variant="standard"
										value={teamMember.doctorName}
										disabled
									/>
									<TextField
										label="Surgical Role"
										fullWidth
										variant="standard"
										value={teamMember.surgicalRoleName}
										disabled
									/>
									<TextField
										label="Participation"
										fullWidth
										variant="standard"
										value={teamMember.participationStatus}
										disabled
									/>
								</Box>
							))
						) : (
							<Typography variant="body2" color="textSecondary">
								No surgical team members assigned.
							</Typography>
						)}

						{/* The team is filled by participation requests now: the trainee applies, the lead
						    approves. The old per-slot Recommended Staff pickers wrote a team the .NET API
						    has no endpoint for, so they are hidden rather than left drawing nothing. */}
						<Typography sx={{ marginTop: "2rem" }} variant="body2" color="textSecondary">
							Team members join by requesting a slot on this surgery and being approved by the
							lead surgeon.
						</Typography>
					</Box>

					<Box mt={4}>
						<Button
							variant="contained"
							color="primary"
							onClick={handleSubmit}
							disabled={saving}>
							{saving ? "Saving..." : "Submit"}
						</Button>
					</Box>
				</>
			)}
		</Paper>
	);
}
