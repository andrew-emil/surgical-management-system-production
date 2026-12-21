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
import { FormTextField } from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";

const STATUS = {
	COMPLETED: "Completed",
	ONGOING: "Ongoing",
	CANCELLED: "Cancelled",
} as const;

/** A doctor the scheduling endpoint recommends; the Select stores the whole row as its value. */
interface RecommendedStaff {
	id: number;
	firstName?: string;
	lastName?: string;
	expertise?: string;
}

interface SurgicalRoleOption {
	id: number;
	name?: string;
}

interface TeamMemberRow {
	name?: string;
	hospitalRole?: string;
	surgicalRole?: string;
	doctorId?: { firstName?: string; lastName?: string; expertise?: string } | string;
	roleId?: { name?: string } | string;
	notes?: string;
}

interface AffiliationOption {
	id: number;
	name?: string;
}

interface DepartmentOption {
	id: number;
	name?: string;
}

/** The legacy surgery payload this form edits, section by section. */
interface SurgeryFormData {
	metadata?: {
		name?: string;
		hospital?: string | number;
		department?: string | number;
		leadSurgeon?: string;
	};
	timeline?: { date?: string; time?: string; status?: string };
	patient?: { diagnosis?: string; comorbidity?: string[] | string; bmi?: string };
	medicalCodes?: { cpt?: string; icd?: string };
	team?: TeamMemberRow[];
	slots?: number;
}

export default function EditSurgery() {
	const query = new URLSearchParams(useLocation().search);
	const id = Number.parseInt(query.get("id") ?? "", 10);

	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [redirect, setRedirect] = useState(false);
	const [formData, setFormData] = useState<SurgeryFormData>({});
	const [affiliation, setAffiliation] = useState<string | number | null>(null);
	const [department, setDepartment] = useState<string | number | null>(null);
	const [recommendedStaffData, setRecommendedStaffData] = useState<RecommendedStaff[]>(
		[]
	);
	const [rolesData, setRolesData] = useState<SurgicalRoleOption[]>([]);
	const [leadSurgeon, setLeadSurgeon] = useState<string | null>(null);
	const [selectedSurgeonIds, setSelectedSurgeonIds] = useState<Array<number | null>>([]);
	const [selectedRoleIds, setSelectedRoleIds] = useState<Array<number | null>>([]);
	const [departmentData, setDepartmentData] = useState<DepartmentOption[]>([]);
	const [affiliationData, setAffiliationData] = useState<AffiliationOption[]>([]);
	const [notes, setNotes] = useState<string[]>([]);

	useEffect(() => {
		if (!id) {
			setLoading(false);
			setError("No surgery selected.");
			return;
		}

		let active = true;
		setLoading(true);

		axiosClient
			.get<SurgeryFormData>(`/surgery/get-surgrey/${id}`)
			.then(({ data }) => {
				if (!active) return;
				setFormData(data);
				setError(null);
				if (data.metadata?.leadSurgeon) setLeadSurgeon(data.metadata.leadSurgeon);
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

	useEffect(() => {
		let active = true;
		setLoading(true);

		axiosClient
			.get<{ affiliations?: AffiliationOption[] }>("/affiliation")
			.then(({ data }) => {
				if (active) setAffiliationData(data.affiliations ?? []);
			})
			.catch(() => {
				if (active) setAffiliationData([]);
			})
			.finally(() => {
				if (active) setLoading(false);
			});

		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		let active = true;

		axiosClient
			.get<SurgicalRoleOption[]>("/surgical-role")
			.then(({ data }) => {
				if (active) setRolesData(data);
			})
			.catch(() => {
				if (active) setRolesData([]);
			});

		return () => {
			active = false;
		};
	}, []);

	// Once the affiliation list arrives, match the surgery's hospital name to an id.
	useEffect(() => {
		const hospitalName = formData.metadata?.hospital;
		if (!hospitalName || affiliationData.length === 0) return;

		const match = affiliationData.find((entry) => entry.name === hospitalName);
		if (match) setAffiliation(match.id);
	}, [affiliationData, formData.metadata?.hospital]);

	useEffect(() => {
		if (!affiliation) return;

		let active = true;

		axiosClient
			.get<{ departments?: DepartmentOption[] }>(`/departments/${affiliation}`)
			.then(({ data }) => {
				if (!active) return;
				setDepartmentData(data.departments ?? []);

				const departmentName = formData.metadata?.department;
				const match = (data.departments ?? []).find(
					(entry) => entry.name === departmentName
				);
				if (match) setDepartment(match.id);
			})
			.catch(() => {
				if (active) setDepartmentData([]);
			});

		return () => {
			active = false;
		};
	}, [affiliation, formData.metadata?.department]);

	useEffect(() => {
		if (!affiliation || !department || !formData.timeline?.date || !formData.timeline?.time)
			return;

		let active = true;

		axiosClient
			.post<{ recommendedStaff?: RecommendedStaff[] }>("/schedule/recommend-staff", {
				affiliationId: Number(affiliation),
				departmentId: Number(department),
				date: formData.timeline.date,
				time: formData.timeline.time,
			})
			.then(({ data }) => {
				if (active) setRecommendedStaffData(data.recommendedStaff ?? []);
			})
			.catch(() => {
				if (active) setRecommendedStaffData([]);
			});

		return () => {
			active = false;
		};
	}, [affiliation, department, formData.timeline?.date, formData.timeline?.time]);

	// The team shown in the payload follows the pickers below.
	useEffect(() => {
		const team = selectedSurgeonIds
			.map((surgeonId, index) => {
				const roleId = selectedRoleIds[index];
				const surgeon = recommendedStaffData.find((entry) => entry.id === surgeonId);
				const role = rolesData.find((entry) => entry.id === roleId);
				if (!surgeon || !role) return null;
				return {
					doctorId: surgeon,
					roleId: role,
					notes: notes[index] ?? "",
				} as unknown as TeamMemberRow;
			})
			.filter((entry): entry is TeamMemberRow => entry !== null);

		setFormData((prev) => ({ ...prev, team }));
	}, [notes, recommendedStaffData, rolesData, selectedRoleIds, selectedSurgeonIds]);

	// The old version copied the top level and then wrote through the copy, which mutated the
	// previous state object; each level is copied here so React sees a new value.
	const handleChange = (path: string, value: unknown) => {
		const keys = path.split(".");
		setFormData((prev) => {
			const updated = { ...prev } as Record<string, unknown>;
			let current: Record<string, unknown> = updated;

			for (let i = 0; i < keys.length - 1; i += 1) {
				const key = keys[i] as string;
				const next = { ...(current[key] as Record<string, unknown> | undefined) };
				current[key] = next;
				current = next;
			}

			current[keys[keys.length - 1] as string] = value;
			return updated as SurgeryFormData;
		});
	};

	const handleAffiliationChange = (event: { target: { value: string | number } }) => {
		const selectedId = event.target.value;
		setAffiliation(selectedId);
		handleChange(
			"metadata.hospital",
			affiliationData.find((entry) => entry.id === selectedId)?.id ?? ""
		);
	};

	const handleDepartmentChange = (event: { target: { value: string | number } }) => {
		const selectedId = event.target.value;
		setDepartment(selectedId);
		handleChange(
			"metadata.department",
			departmentData.find((entry) => entry.id === selectedId)?.id ?? ""
		);
	};

	// The pickers hold ids rather than whole objects: MUI only types string/number values, and
	// the old object values made the selected row impossible to compare on a re-render.
	const handleSurgeonChange = (
		index: number,
		event: { target: { value: string | number } }
	) => {
		const value = event.target.value;
		const surgeonId = value === "" ? null : Number(value);
		setSelectedSurgeonIds((prev) =>
			prev.map((entry, i) => (i === index ? surgeonId : entry))
		);
	};

	const handleRoleChange = (
		index: number,
		event: { target: { value: string | number } }
	) => {
		const value = event.target.value;
		const roleId = value === "" ? null : Number(value);
		setSelectedRoleIds((prev) => prev.map((entry, i) => (i === index ? roleId : entry)));
	};

	const handleNotesChange = (
		index: number,
		event: { target: { value: string } }
	) => {
		const value = event.target.value;
		setNotes((prev) => prev.map((entry, i) => (i === index ? value : entry)));
	};

	const handleSubmit = () => {
		const team = selectedSurgeonIds
			.map((surgeonId, index) => {
				const roleId = selectedRoleIds[index];
				if (surgeonId === null || roleId === null) return null;
				return {
					doctorId: surgeonId,
					roleId,
					notes: notes[index] ?? "",
				};
			})
			.filter((entry) => entry !== null);

		const payload = {
			surgeryId: id,
			hospitalId: Number(affiliation),
			departmentId: Number(department),
			name: formData.metadata?.name,
			date: formData.timeline?.date,
			time: formData.timeline?.time,
			status: formData.timeline?.status,
			diagnosis: formData.patient?.diagnosis,
			cpt: formData.medicalCodes?.cpt,
			icd: formData.medicalCodes?.icd,
			comorbidity: formData.patient?.comorbidity,
			bmi: formData.patient?.bmi,
			team,
		};

		setLoading(true);
		axiosClient
			.put("/surgery", payload)
			.then(() => {
				setRedirect(true);
			})
			.catch((caught: unknown) => {
				setError(getApiMessage(caught, "The surgery could not be saved."));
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

			<Grid2 container spacing={2}>
				<Grid2 size={6}>
					<TextField
						label="Surgery Name"
						fullWidth
						variant="standard"
						value={formData.metadata?.name ?? ""}
						onChange={(event) => handleChange("metadata.name", event.target.value)}
					/>
				</Grid2>
				<Grid2 size={6}>
					<FormControl variant="standard" sx={{ minWidth: "100%" }}>
						<InputLabel id="department-select-label">Departments</InputLabel>
						<Select<string | number>
							labelId="department-select-label"
							id="department-select"
							value={department ?? ""}
							onChange={handleDepartmentChange}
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
					<FormControl variant="standard" sx={{ minWidth: "100%" }}>
						<InputLabel id="affiliation-select-label">Affiliations</InputLabel>
						<Select<string | number>
							labelId="affiliation-select-label"
							id="affiliation-select"
							value={affiliation ?? ""}
							onChange={handleAffiliationChange}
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
					<TextField
						label="Lead Surgeon"
						type="text"
						variant="standard"
						fullWidth
						value={leadSurgeon ?? ""}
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
						value={formData.timeline?.date?.slice(0, 10) ?? ""}
						onChange={(event) => handleChange("timeline.date", event.target.value)}
					/>
				</Grid2>
				<Grid2 size={6}>
					<TextField
						label="Time"
						type="time"
						fullWidth
						variant="standard"
						slotProps={{ inputLabel: { shrink: true } }}
						value={formData.timeline?.time ?? ""}
						onBlur={(event) => handleChange("timeline.time", event.target.value)}
					/>
				</Grid2>
				<Grid2 size={6}>
					<FormControl variant="standard" sx={{ minWidth: "100%" }}>
						<InputLabel id="status-select-label">Status</InputLabel>
						<Select
							labelId="status-select-label"
							id="status-select"
							value={formData.timeline?.status ?? ""}
							onChange={(event) =>
								handleChange("timeline.status", event.target.value)
							}
							label="Status">
							<MenuItem value={STATUS.COMPLETED}>{STATUS.COMPLETED}</MenuItem>
							<MenuItem value={STATUS.ONGOING}>{STATUS.ONGOING}</MenuItem>
							<MenuItem value={STATUS.CANCELLED}>{STATUS.CANCELLED}</MenuItem>
						</Select>
					</FormControl>
				</Grid2>
				<Grid2 size={6}>
					<TextField
						label="Diagnosis"
						fullWidth
						variant="standard"
						value={formData.patient?.diagnosis ?? ""}
						onChange={(event) => handleChange("patient.diagnosis", event.target.value)}
					/>
				</Grid2>
				<Grid2 size={6}>
					<TextField
						label="CPT Code"
						fullWidth
						variant="standard"
						value={formData.medicalCodes?.cpt ?? ""}
						onChange={(event) => handleChange("medicalCodes.cpt", event.target.value)}
					/>
				</Grid2>
				<Grid2 size={6}>
					<TextField
						label="ICD Code"
						variant="standard"
						fullWidth
						value={formData.medicalCodes?.icd ?? ""}
						onChange={(event) => handleChange("medicalCodes.icd", event.target.value)}
					/>
				</Grid2>
				<Grid2 size={6}>
					<TextField
						label="comorbidity"
						variant="standard"
						fullWidth
						value={
							Array.isArray(formData.patient?.comorbidity)
								? formData.patient.comorbidity.join(",")
								: (formData.patient?.comorbidity ?? "")
						}
						onChange={(event) =>
							handleChange("patient.comorbidity", event.target.value.split(","))
						}
					/>
				</Grid2>
				<Grid2 size={6}>
					<TextField
						label="bmi"
						variant="standard"
						fullWidth
						value={formData.patient?.bmi ?? ""}
						onChange={(event) => handleChange("patient.bmi", event.target.value)}
					/>
				</Grid2>
			</Grid2>

			<Box mt={4}>
				<Typography variant="h6" gutterBottom>
					Surgical Team
				</Typography>
				{(formData.team ?? []).length > 0 ? (
					(formData.team ?? []).map((teamMember, index) => {
						const doctor =
							typeof teamMember.doctorId === "object" ? teamMember.doctorId : undefined;
						const role =
							typeof teamMember.roleId === "object" ? teamMember.roleId : undefined;

						return (
							<Box
								key={index}
								sx={{
									width: "100%",
									display: "flex",
									flexDirection: "column",
									gap: "1rem",
								}}>
								<Box
									sx={{
										display: "flex",
										flexDirection: "row",
										width: "50%",
										gap: "1rem",
									}}>
									<TextField
										label="Name"
										fullWidth
										variant="standard"
										value={
											teamMember.name ??
											`Dr/ ${doctor?.firstName ?? ""} ${doctor?.lastName ?? ""}`.trim()
										}
										disabled
									/>
									<TextField
										label="Hospital Role"
										fullWidth
										variant="standard"
										value={teamMember.hospitalRole ?? doctor?.expertise ?? ""}
										disabled
									/>
									<TextField
										label="Surgical Role"
										fullWidth
										variant="standard"
										value={teamMember.surgicalRole ?? role?.name ?? ""}
										disabled
									/>
								</Box>
							</Box>
						);
					})
				) : (
					<Typography variant="body2" color="textSecondary">
						No surgical team members assigned.
					</Typography>
				)}

				<Typography sx={{ marginTop: "2rem" }} variant="h6" gutterBottom>
					Recommended Staff
				</Typography>
				{Array.from({ length: Number(formData.slots ?? 0) }).map((_, index) => (
					<Box
						key={index}
						sx={{
							width: "100%",
							display: "flex",
							flexDirection: "column",
							gap: "1rem",
						}}>
						<Box
							sx={{
								display: "flex",
								flexDirection: "row",
								width: "50%",
								gap: "1rem",
							}}>
							<FormControl variant="standard" sx={{ minWidth: "100%" }}>
								<InputLabel id={`staff-select-label-${index}`}>
									Recommended Staff
								</InputLabel>
								<Select
									labelId={`staff-select-label-${index}`}
									id={`staff-select-${index}`}
									value={selectedSurgeonIds[index] ?? ""}
									onChange={(event) => handleSurgeonChange(index, event)}
									label="Recommended Staff">
									<MenuItem value="">
										<em>None</em>
									</MenuItem>
									{recommendedStaffData.map((surgeon) => (
										<MenuItem key={surgeon.id} value={surgeon.id}>
											{`${surgeon.firstName ?? ""} ${surgeon.lastName ?? ""}|${surgeon.expertise ?? ""}`}
										</MenuItem>
									))}
								</Select>
							</FormControl>

							<FormControl variant="standard" sx={{ minWidth: "100%" }}>
								<InputLabel id={`role-select-label-${index}`}>Role</InputLabel>
								<Select
									labelId={`role-select-label-${index}`}
									id={`role-select-${index}`}
									value={selectedRoleIds[index] ?? ""}
									onChange={(event) => handleRoleChange(index, event)}
									label="Role">
									<MenuItem value="">
										<em>None</em>
									</MenuItem>
									{rolesData.map((role) => (
										<MenuItem key={role.id} value={role.id}>
											{role.name}
										</MenuItem>
									))}
								</Select>
							</FormControl>
						</Box>

						<FormControl variant="standard" sx={{ minWidth: "100%" }}>
							<FormTextField
								label="Notes"
								value={notes[index] ?? ""}
								onChange={(event) => handleNotesChange(index, event)}
								multiline
								rows={3}
								variant="outlined"
							/>
						</FormControl>
					</Box>
				))}
			</Box>

			<Box mt={4}>
				<Button variant="contained" color="primary" onClick={handleSubmit}>
					Submit
				</Button>
			</Box>
		</Paper>
	);
}
