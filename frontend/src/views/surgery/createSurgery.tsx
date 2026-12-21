import {
	Alert,
	Box,
	Card,
	CardContent,
	Checkbox,
	Divider,
	FormControl,
	Grid,
	InputLabel,
	List,
	ListItem,
	ListItemText,
	MenuItem,
	Select,
	Skeleton,
	Typography,
} from "@mui/material";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import Step from "@mui/material/Step";
import StepButton from "@mui/material/StepButton";
import Stepper from "@mui/material/Stepper";
import * as React from "react";
import { useEffect, useRef, useState } from "react";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";
import { FormContainer, FormTextField } from "../../components/StyledComponents";

const steps = ["Surgery Details", "Surgery Team", "Review Surgery"];

/**
 * The surgery wizard's own payload: the shape the old Node API accepted, field by field. It is
 * replaced when the .NET surgery endpoints land (docs/PLAN.md section 11).
 */
interface TeamMemberInput {
	doctorId: number | string;
	roleId: number | string;
	notes: string;
}

interface SurgeryPayload {
	name?: string;
	slots?: string;
	date?: string;
	time?: string;
	estimatedEndTime?: string;
	cptCode?: string;
	icdCode?: string;
	patientBmi?: string;
	patientComorbidity?: string[];
	patientDiagnosis?: string;
	affiliation?: number | string | null;
	department?: number | string;
	procedure?: number | string | number[];
	equipment?: number[];
	leadSurgeon?: number | string | null;
	procedureTypeId?: number | string | number[];
	hospitalId?: number | string;
	departmentId?: number | string;
	doctorsTeam?: TeamMemberInput[];
	surgeryEquipments?: number[];
}

/** A row from one of the lookup endpoints (affiliations, departments, equipment, roles). */
interface LookupRow {
	id: number;
	name?: string;
	equipment_name?: string;
	category?: string;
	surgicalRole?: string;
	[key: string]: unknown;
}

/** A doctor the scheduling endpoint recommends for a slot. */
interface RecommendedStaffRow {
	id: number;
	name?: string;
	firstName?: string;
	lastName?: string;
	surgicalRole?: string;
	[key: string]: unknown;
}

interface StepProps {
	payload: SurgeryPayload;
	setPayload: React.Dispatch<React.SetStateAction<SurgeryPayload>>;
	onComplete: () => void;
}

/** The value of a text input, or "" before it mounts. */
const valueOf = (ref: React.RefObject<HTMLInputElement | null>): string =>
	ref.current?.value ?? "";

function StepOne({ payload, setPayload, onComplete }: StepProps) {
	const nameRef = useRef<HTMLInputElement | null>(null);
	const slotRef = useRef<HTMLInputElement | null>(null);
	const dateRef = useRef<HTMLInputElement | null>(null);
	const timeRef = useRef<HTMLInputElement | null>(null);
	const estimatedEndTimeRef = useRef<HTMLInputElement | null>(null);
	const cptCodeRef = useRef<HTMLInputElement | null>(null);
	const icdCodeRef = useRef<HTMLInputElement | null>(null);
	const patientBmiRef = useRef<HTMLInputElement | null>(null);
	const patientComorbidityRef = useRef<HTMLInputElement | null>(null);
	const patientDiagnosisRef = useRef<HTMLInputElement | null>(null);

	const [err, setErr] = useState<Record<string, string> | null>(null);
	const [msg] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [affiliation, setAffiliation] = useState<number | string | null>(null);
	const [department, setDepartment] = useState<number | string>("");
	const [equipment, setEquipment] = useState<number[]>([]);
	const [procedure, setProcedure] = useState<number | string | number[]>([]);
	const [affiliationData, setAffiliationData] = useState<LookupRow[]>([]);
	const [patientComorbidityData, setPatientComorbidityData] = useState<string[]>([]);
	const [procedureTypeData, setProcedureTypeData] = useState<LookupRow[]>([]);
	const [departmentData, setDepartmentData] = useState<LookupRow[]>([]);
	const [equipmentData, setEquipmentData] = useState<LookupRow[]>([]);

	useEffect(() => {
		setLoading(true);
		axiosClient
			.get("/affiliations", { withCredentials: true })
			.then(({ data }) => {
				setAffiliationData(Array.isArray(data) ? data : (data.affiliations ?? []));
				setLoading(false);
			})
			.catch(() => setLoading(false));
	}, []);
	useEffect(() => {
		setLoading(true);
		axiosClient
			.get("/surgical-equipments", { withCredentials: true })
			.then(({ data }) => {
				setEquipmentData(Array.isArray(data) ? data : (data.items ?? []));
				setLoading(false);
			})
			.catch(() => setLoading(false));
	}, []);
	useEffect(() => {
		setLoading(true);
		axiosClient
			.get("/procedure-types", { withCredentials: true })
			.then(({ data }) => {
				setProcedureTypeData(data);
				setLoading(false);
			})
			.catch(() => {});
	}, []);

	useEffect(() => {
		if (affiliation) {
			// GET /departments/{id} is "one department by id" and answers with an object; the list
			// for an affiliation is GET /departments/affiliation/{affiliationId}. Calling the former
			// here read `.departments` off a single department, set the list to undefined, and left
			// the Department select disabled (and the screen crashing) after any affiliation pick.
			axiosClient
				.get(`/departments/affiliation/${affiliation}`, { withCredentials: true })
				.then(({ data }) => {
					setDepartmentData(Array.isArray(data) ? data : []);
				})
				.catch(() => setDepartmentData([]));
		}
	}, [affiliation]);

	if (loading) {
		return (
			<FormContainer>
				<Skeleton variant="rounded" width={720} height={526} />
			</FormContainer>
		);
	}

	const validateFields = () => {
		const newErrors: Record<string, string> = {};
		if (!valueOf(nameRef)) newErrors.name = "Name is required";
		if (!valueOf(slotRef)) newErrors.slots = "Slots are required";
		if (!valueOf(dateRef)) newErrors.date = "Date is required";
		if (!valueOf(timeRef)) newErrors.time = "Time is required";
		if (!valueOf(estimatedEndTimeRef))
			newErrors.estimatedEndTime = "Estimated end time is required";
		if (!valueOf(cptCodeRef)) newErrors.cptCode = "CPT Code is required";
		if (!valueOf(icdCodeRef)) newErrors.icdCode = "ICD Code is required";
		if (!affiliation) newErrors.affiliation = "Affiliation is required";
		if (!department) newErrors.department = "Department is required";
		if (!procedure) newErrors.procedure = "Procedure is required";

		setErr(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const collectPayload = () => {
		if (!validateFields()) return;

		setPayload({
			...payload,
			name: valueOf(nameRef),
			slots: valueOf(slotRef),
			date: valueOf(dateRef),
			time: valueOf(timeRef),
			estimatedEndTime: valueOf(estimatedEndTimeRef),
			cptCode: valueOf(cptCodeRef),
			icdCode: valueOf(icdCodeRef),
			patientBmi: valueOf(patientBmiRef),
			patientDiagnosis: valueOf(patientDiagnosisRef),
			patientComorbidity: patientComorbidityData,
			affiliation,
			department,
			equipment,
			procedure,
		});
		onComplete();
	};

	const handleAffiliationChange = (event: {
		target: { value: string | number };
	}) => {
		setAffiliation(event.target.value);
	};
	const handleDepartmentChange = (event: {
		target: { value: string | number };
	}) => {
		setDepartment(event.target.value);
	};
	const handleProcedureChange = (event: {
		target: { value: string | number | number[] };
	}) => {
		setProcedure(event.target.value);
	};
	const handleEquipmentChange = (event: { target: { value: string | number[] } }) => {
		const {
			target: { value },
		} = event;

		const parsed =
			typeof value === "string"
				? value.split(",").map((entry) => Number.parseInt(entry, 10))
				: value.map((entry) => Number.parseInt(String(entry), 10));

		setEquipment(parsed);
	};

	const handlePatientComorbidityChange = (ev: { preventDefault: () => void }) => {
		ev.preventDefault();
		const comorbidityArray = valueOf(patientComorbidityRef).split(",");
		setPatientComorbidityData(comorbidityArray);
	};

	return (
		<FormContainer
			sx={{
				display: "flex",
				flexDirection: "column",
				width: "100%",
				height: "70%",
				minHeight: "70%",
			}}>
			{err && (
				<Alert severity="error" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Error</AlertTitle>
					{Object.values(err).join(", ")}
				</Alert>
			)}
			{msg && (
				<Alert severity="success" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Success</AlertTitle>
					{msg}
				</Alert>
			)}
			<form style={{ width: "100%" }}>
				<Box
					sx={{
						display: "flex",
						flexDirection: { xs: "column", sm: "row" },
						gap: "1rem",
					}}>
					<Box sx={{ width: { xs: "100%", sm: "50%" } }}>
						<FormTextField
							inputRef={nameRef}
							type="name"
							label="Name"
							variant="standard"
							required
						/>
						<FormTextField
							inputRef={slotRef}
							type="number"
							label="Slots"
							variant="standard"
							required
						/>
						<FormTextField
							inputRef={dateRef}
							type="date"
							label="Date"
							variant="standard"
							required
							InputLabelProps={{
								shrink: true,
							}}
						/>
						<FormTextField
							inputRef={timeRef}
							type="time"
							label="Time"
							variant="standard"
							required
							InputLabelProps={{
								shrink: true,
							}}
						/>
						<FormTextField
							inputRef={estimatedEndTimeRef}
							type="time"
							label="Estimated End Time"
							variant="standard"
							required
							InputLabelProps={{
								shrink: true,
							}}
						/>
						<FormTextField
							inputRef={cptCodeRef}
							type="text"
							label="CPT Code"
							variant="standard"
							required
						/>
						<FormTextField
							inputRef={icdCodeRef}
							type="text"
							label="ICD Code"
							variant="standard"
							required
						/>
					</Box>
					<Box sx={{ width: { xs: "100%", sm: "50%" } }}>
						<FormControl variant="standard" sx={{ minWidth: "100%" }}>
							<InputLabel id="field-1-label">
								Affiliations
							</InputLabel>
							<Select<string | number>
								labelId="field-1-label"
								id="field-1-select"
								value={affiliation ?? ""}
								onChange={handleAffiliationChange}
								label="Affiliation">
								<MenuItem value="">
									<em>None</em>
								</MenuItem>
								{affiliationData.map((affiliation) => (
									<MenuItem key={affiliation.id} value={affiliation.id}>
										{affiliation.name}
									</MenuItem>
								))}
							</Select>
						</FormControl>
						<FormControl
							variant="standard"
							sx={{ minWidth: "100%", marginTop: "1rem" }}>
							<InputLabel id="field-2-label">
								Departments
							</InputLabel>
							<Select
								labelId="field-2-label"
								id="field-2-select"
								value={department}
								onChange={handleDepartmentChange}
								label="Department"
								disabled={departmentData.length === 0}>
								<MenuItem value="">
									<em>None</em>
								</MenuItem>
								{departmentData.length > 0 ? (
									departmentData.map((department) => (
										<MenuItem key={department.id} value={department.id}>
											{department.name}
										</MenuItem>
									))
								) : (
									<MenuItem></MenuItem>
								)}
							</Select>
						</FormControl>
						<FormControl
							variant="standard"
							sx={{ minWidth: "100%", marginTop: "1rem" }}>
							<InputLabel id="field-3-label">
								Procedure Type
							</InputLabel>
							<Select<string | number | number[]>
								labelId="field-3-label"
								id="field-3-select"
								value={procedure}
								onChange={handleProcedureChange}
								label="Procedure Type">
								<MenuItem value="">
									<em>None</em>
								</MenuItem>
								{procedureTypeData.length > 0 ? (
									procedureTypeData.map((procedure) => (
										<MenuItem key={procedure.id} value={procedure.id}>
											{procedure.name}
										</MenuItem>
									))
								) : (
									<MenuItem></MenuItem>
								)}
							</Select>
						</FormControl>
						<FormControl
							variant="standard"
							sx={{
								minWidth: "100%",
								marginTop: "1rem",
								marginBottom: "1rem",
							}}>
							<InputLabel id="equipment-label">
								Equipments
							</InputLabel>
							<Select
								labelId="equipment-label"
								id="demo-multiple-checkbox"
								multiple
								value={equipment}
								onChange={handleEquipmentChange}
								renderValue={(selected) => selected.join(", ")}
								label="Equipment">
								<MenuItem value="">
									<em>None</em>
								</MenuItem>
								{equipmentData.length > 0 ? (
									equipmentData.map((eq) => (
										<MenuItem key={eq.id} value={eq.id}>
											<Checkbox
												checked={equipment.includes(eq.id)}
											/>
											<ListItemText primary={eq.equipment_name} />
										</MenuItem>
									))
								) : (
									<MenuItem></MenuItem>
								)}
							</Select>
						</FormControl>
						<FormTextField
							inputRef={patientBmiRef}
							type="number"
							label="Patient BMI"
							variant="standard"
						/>
						<FormTextField
							inputRef={patientDiagnosisRef}
							type="text"
							label="Patient Diagnosis"
							variant="standard"
						/>
						<FormTextField
							inputRef={patientComorbidityRef}
							onBlur={handlePatientComorbidityChange}
							type="text"
							label="Patient Comorbidity"
							placeholder="Example: Hypertension, Diabetes"
							variant="standard"
							InputLabelProps={{
								shrink: true,
							}}
						/>
					</Box>
				</Box>
			</form>
			<Button variant="contained" sx={{ mt: 3 }} onClick={collectPayload}>
				Complete Step
			</Button>
		</FormContainer>
	);
}

function StepTwo({ payload, setPayload, onComplete }: StepProps) {
	const [err, setErr] = useState<Record<string, string> | null>(null);
	const [loading, setLoading] = useState(false);
	const [leadSurgeon, setLeadSurgeon] = useState<number | string | null>(null);
	const [recommendedStaffData, setRecommendedStaffData] = useState<RecommendedStaffRow[]>([]);
	const [rolesData, setRolesData] = useState<LookupRow[]>([]);

	// Maintain separate state for each selected staff, role, and notes
	const [selectedSurgeons, setSelectedSurgeons] = useState<Array<number | string>>([]);
	const [selectedRoles, setSelectedRoles] = useState<Array<number | string>>([]);
	const [notes, setNotes] = useState<string[]>([]); // New state for notes

	useEffect(() => {
		setLoading(true);
		axiosClient
			.post(
				"/schedule/recommend-staff",
				{
					affiliationId: payload["affiliation"],
					departmentId: payload["department"],
					date: payload["date"],
					time: payload["time"],
				},
				{ withCredentials: true }
			)
			.then(({ data }) => {
				setRecommendedStaffData(data.recommendedStaff);
				setLoading(false);
			})
			.catch((caught: unknown) => {
				setErr({
					general: getApiMessage(caught, "The recommended staff could not be loaded."),
				});
			});
		// Mount only on purpose: this asks for recommendations for the slot chosen in step one and
		// must not re-run when the payload changes underneath it.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		setLoading(true);
		axiosClient
			.get("/surgical-role", { withCredentials: true })
			.then(({ data }) => {
				setRolesData(data);
				setLoading(false);
			})
			.catch(() => {});
	}, []);

	if (loading) {
		return (
			<FormContainer>
				<Skeleton variant="rounded" width={720} height={526} />
			</FormContainer>
		);
	}

	const handleSurgeonChange = (
		index: number,
		event: { target: { value: string | number } }
	) => {
		const newSurgeons = [...selectedSurgeons];
		newSurgeons[index] = event.target.value;
		setSelectedSurgeons(newSurgeons);
	};

	const handleRoleChange = (
		index: number,
		event: { target: { value: string | number } }
	) => {
		const newRoles = [...selectedRoles];
		newRoles[index] = event.target.value;
		setSelectedRoles(newRoles);
	};

	const handleNotesChange = (
		index: number,
		event: { target: { value: string } }
	) => {
		const newNotes = [...notes];
		newNotes[index] = event.target.value; // Update the specific index for notes
		setNotes(newNotes);
	};

	const validateFields = () => {
		const newErrors: Record<string, string> = {};
		if (!leadSurgeon) newErrors.name = "Name is required";
		setErr(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const collectPayload = () => {
		if (!validateFields()) return;

		const team = selectedSurgeons
			.map((surgeon, index) => {
				if (surgeon && selectedRoles[index]) {
					return {
						doctorId: surgeon,
						roleId: selectedRoles[index],
						notes: notes[index] || "", // Include notes for each surgeon
					};
				}
				return null;
			})
			.filter((item) => item !== null);

		setPayload({
			...payload,
			hospitalId: payload.affiliation ?? undefined,
			departmentId: payload.department,
			name: payload.name,
			leadSurgeon: leadSurgeon,
			procedureTypeId: payload.procedure,
			doctorsTeam: team,
			slots: payload.slots ?? "",
			date: payload.date,
			time: payload.time,
			estimatedEndTime: payload.estimatedEndTime,
			surgeryEquipments: payload.equipment,
			cptCode: payload.cptCode,
			icdCode: payload.icdCode,
			patientBmi: payload.patientBmi ?? "",
			patientComorbidity: payload.patientComorbidity,
			patientDiagnosis: payload.patientDiagnosis,
		});

		onComplete();
	};

	return (
		<FormContainer
			sx={{
				display: "flex",
				flexDirection: "column",
				width: "100%",
				height: "70%",
				minHeight: "70%",
			}}>
			{err && (
				<Alert severity="error" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Error</AlertTitle>
					{Object.values(err).join(", ")}
				</Alert>
			)}

			<form style={{ width: "100%" }}>
				<Box sx={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
					<Box sx={{ width: "100%" }}>
						<FormControl variant="standard" sx={{ minWidth: "100%" }}>
							<InputLabel id="field-4-label">
								Lead Surgeon
							</InputLabel>
							<Select
								labelId="field-4-label"
								id="field-4-select"
								value={leadSurgeon}
								onChange={(event) => setLeadSurgeon(event.target.value)}
								label="Lead Surgeon">
								<MenuItem value="">
									<em>None</em>
								</MenuItem>
								{recommendedStaffData.map((Surgeon) => (
									<MenuItem key={Surgeon.id} value={Surgeon.id}>
										{Surgeon.firstName +
											" " +
											Surgeon.lastName +
											"|" +
											Surgeon.expertise}
									</MenuItem>
								))}
							</Select>
						</FormControl>
					</Box>

					<Box
						sx={{
							display: "flex",
							flexWrap: "wrap",
							gap: "1rem",
							width: "calc(100% - 1rem)",
						}}>
						{Array.from({ length: Number(payload.slots ?? 0) }).map((_, index) => (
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
										<InputLabel
											id={`demo-simple-select-standard-label-${index}`}>
											Recommended Staff
										</InputLabel>
										<Select
											labelId={`demo-simple-select-standard-label-${index}`}
											id={`demo-simple-select-standard-${index}`}
											value={selectedSurgeons[index] || ""}
											onChange={(event) => handleSurgeonChange(index, event)}
											label="Recommended Staff">
											<MenuItem value="">
												<em>None</em>
											</MenuItem>
											{recommendedStaffData.map((Surgeon) => (
												<MenuItem key={Surgeon.id} value={Surgeon.id}>
													{Surgeon.firstName +
														" " +
														Surgeon.lastName +
														"|" +
														Surgeon.expertise}
												</MenuItem>
											))}
										</Select>
									</FormControl>

									<FormControl variant="standard" sx={{ minWidth: "100%" }}>
										<InputLabel id={`role-select-label-${index}`}>
											Role
										</InputLabel>
										<Select
											labelId={`role-select-label-${index}`}
											id={`role-select-${index}`}
											value={selectedRoles[index] || ""}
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
								{/* Add Notes Field */}
								<FormControl variant="standard" sx={{ minWidth: "100%" }}>
									<FormTextField
										label="Notes"
										value={notes[index] || ""}
										onChange={(event) => handleNotesChange(index, event)}
										multiline
										rows={3}
										variant="outlined"
									/>
								</FormControl>
							</Box>
						))}
					</Box>
				</Box>
			</form>

			<Button variant="contained" sx={{ mt: 3 }} onClick={collectPayload}>
				Complete Step
			</Button>
		</FormContainer>
	);
}

function StepThree({ payload }: { payload: SurgeryPayload }) {
	const [loading, setLoading] = useState(false);
	const [err, setErr] = useState<Record<string, string> | null>(null);
	const [redirect, setRedirect] = useState(false);
	const {
		name,
		leadSurgeon,
		procedureTypeId,
		hospitalId,
		departmentId,
		date,
		time,
		estimatedEndTime,
		doctorsTeam,
		slots,
		surgeryEquipments,
		cptCode,
		icdCode,
		patientBmi,
		patientComorbidity,
		patientDiagnosis,
	} = payload;

	const confirmSurgery = () => {
		setLoading(true);
		axiosClient
			.post("/surgery", payload, { withCredentials: true })
			.then(() => {
				setRedirect(true);
			})
			.catch((caught: unknown) => {
				setErr({ general: getApiMessage(caught, "The surgery could not be created.") });
			})
			.finally(() => {
				setLoading(false);
			});
	};
	if (redirect) {
		window.location.href = "/surgeries";
	}

	return (
		<Box sx={{ width: "100%", p: 3 }}>
			{err && (
				<Alert severity="error" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Error</AlertTitle>
					{Object.values(err).join(", ")}
				</Alert>
			)}
			<Typography variant="h5" gutterBottom>
				Review Surgery Details
			</Typography>

			<Card variant="outlined" sx={{ mb: 2 }}>
				<CardContent>
					<Typography variant="h6">Basic Information</Typography>
					<Divider sx={{ mb: 2 }} />
					<Grid container spacing={2}>
						<Grid item xs={6}>
							<Typography>
								<strong>Name:</strong> {name}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Lead Surgeon ID:</strong> {leadSurgeon}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Procedure ID:</strong> {procedureTypeId}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Hospital ID:</strong> {hospitalId}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Department ID:</strong> {departmentId}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Slots:</strong> {slots}
							</Typography>
						</Grid>
					</Grid>
				</CardContent>
			</Card>

			<Card variant="outlined" sx={{ mb: 2 }}>
				<CardContent>
					<Typography variant="h6">Timing</Typography>
					<Divider sx={{ mb: 2 }} />
					<Grid container spacing={2}>
						<Grid item xs={6}>
							<Typography>
								<strong>Date:</strong> {date}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Time:</strong> {time}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Estimated End Time:</strong> {estimatedEndTime}
							</Typography>
						</Grid>
					</Grid>
				</CardContent>
			</Card>

			<Card variant="outlined" sx={{ mb: 2 }}>
				<CardContent>
					<Typography variant="h6">Doctors Team</Typography>
					<Divider sx={{ mb: 2 }} />
					<List>
						{(doctorsTeam ?? []).map((member, index) => (
							<ListItem key={index} alignItems="flex-start">
								<ListItemText
									primary={`Doctor ID: ${member.doctorId}`}
									secondary={
										<>
											<Typography component="span" variant="body2">
												Role ID: {member.roleId}
											</Typography>
											<br />
											Notes: {member.notes}
										</>
									}
								/>
							</ListItem>
						))}
					</List>
				</CardContent>
			</Card>

			<Card variant="outlined" sx={{ mb: 2 }}>
				<CardContent>
					<Typography variant="h6">Surgery Equipments</Typography>
					<Divider sx={{ mb: 2 }} />
					<List>
						{(surgeryEquipments ?? []).map((item, index) => (
							<ListItem key={index}>
								<ListItemText primary={item} />
							</ListItem>
						))}
					</List>
				</CardContent>
			</Card>

			<Card variant="outlined" sx={{ mb: 2 }}>
				<CardContent>
					<Typography variant="h6">Medical Information</Typography>
					<Divider sx={{ mb: 2 }} />
					<Grid container spacing={2}>
						<Grid item xs={6}>
							<Typography>
								<strong>CPT Code:</strong> {cptCode}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>ICD Code:</strong> {icdCode}
							</Typography>
						</Grid>
						<Grid item xs={6}>
							<Typography>
								<strong>Patient BMI:</strong> {patientBmi}
							</Typography>
						</Grid>
						<Grid item xs={12}>
							<Typography>
								<strong>Patient Comorbidities:</strong>
							</Typography>
							<List dense>
								{(patientComorbidity ?? []).map((com, index) => (
									<ListItem key={index}>
										<ListItemText primary={com} />
									</ListItem>
								))}
							</List>
						</Grid>
						<Grid item xs={12}>
							<Typography>
								<strong>Diagnosis:</strong> {patientDiagnosis}
							</Typography>
						</Grid>
					</Grid>
				</CardContent>
			</Card>
			<Button
				loading={loading}
				variant="contained"
				sx={{ mt: 3 }}
				onClick={confirmSurgery}>
				Confirm Surgery
			</Button>
		</Box>
	);
}

export default function HorizontalNonLinearStepper() {
	const [activeStep, setActiveStep] = React.useState(0);
	const [completed, setCompleted] = React.useState({});
	const [payload, setPayload] = React.useState({});

	const totalSteps = () => {
		return steps.length;
	};

	const completedSteps = () => {
		return Object.keys(completed).length;
	};

	const isLastStep = () => {
		return activeStep === totalSteps() - 1;
	};

	const allStepsCompleted = () => {
		return completedSteps() === totalSteps();
	};

	const handleNext = () => {
		const newActiveStep =
			isLastStep() && !allStepsCompleted()
				? steps.findIndex((_step, i) => !(i in completed))
				: activeStep + 1;
		setActiveStep(newActiveStep);
	};

	const handleBack = () => {
		setActiveStep(activeStep - 1);
	};

	const handleStep = (step: number) => () => {
		setActiveStep(step);
	};

	const handleComplete = () => {
		setCompleted({ ...completed, [activeStep]: true });
		handleNext();
	};

	const handleReset = () => {
		setActiveStep(0);
		setCompleted({});
	};

	return (
		<Box sx={{ width: "100%" }}>
			<Stepper activeStep={activeStep} alternativeLabel>
				{steps.map((label, index) => (
					<Step key={label}>
						<StepButton onClick={handleStep(index)}>{label}</StepButton>
					</Step>
				))}
			</Stepper>
			<Box
				sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
				{activeStep === 0 && <StepOne payload={payload} setPayload={setPayload} onComplete={handleComplete} />}
				{activeStep === 1 && <StepTwo payload={payload} setPayload={setPayload} onComplete={handleComplete} />}
				{activeStep === 2 && <StepThree payload={payload} />}

				<Box sx={{ display: "flex", justifyContent: "center", width: "100%" }}>
					<Button
						disabled={activeStep === 0}
						onClick={handleBack}
						sx={{ width: "auto", marginTop: "1rem" }}>
						Back
					</Button>
					<Button
						disabled={activeStep === 0 || activeStep === 2}
						onClick={handleReset}
						sx={{ width: "auto", marginTop: "1rem" }}>
						Reset
					</Button>
				</Box>
			</Box>
		</Box>
	);
}
