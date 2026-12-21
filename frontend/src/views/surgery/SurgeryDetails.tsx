import {
	AccessTime,
	CheckCircle,
	MedicalInformation,
	MedicalServices,
	MonitorHeart,
	Person,
} from "@mui/icons-material";
import {
	Avatar,
	Box,
	Chip,
	Container,
	Divider,
	Grid2,
	List,
	ListItem,
	ListItemText,
	Paper,
	Stack,
	Tooltip,
	Typography,
} from "@mui/material";
import { useState } from "react";
import { useLoaderData } from "react-router-dom";

import RatingsSection from "./../../components/surgery/RatingSection";
import { useStateContext } from "../../context/contextprovider";
import { convertImage } from "../../utils/convertImage";

/**
 * The surgery payload the old Node API returned (metadata / timeline / patient / outcomes).
 * It is what the loader gives this page today; the .NET surgery read model replaces it in the
 * phase that builds those endpoints (docs/PLAN.md section 10).
 */
interface SurgeryEquipmentRow {
	id: string;
	equipment_name?: string;
	photo?: { data?: ArrayBuffer } | null;
}

interface TeamMemberRow {
	id: string;
	name?: string;
	surgicalRole?: string;
}

interface RatingBreakdownRow {
	id: string;
	stars: number;
	[key: string]: unknown;
}

interface SurgeryDetailsPayload {
	metadata: {
		id?: string;
		name?: string;
		hospital?: string;
		department?: string;
		leadSurgeon?: string;
		surgeryEquipments?: SurgeryEquipmentRow[];
	};
	timeline: { status?: string; date?: string; time?: string };
	medicalCodes?: { cpt?: string; icd?: string };
	team?: TeamMemberRow[];
	patient?: { bmi?: string | number; comorbidity?: string[]; diagnosis?: string };
	outcomes?: { duration?: string | number; dischargeStatus?: string; result?: string };
	ratings?: { average?: number | null; count?: number; breakdown?: RatingBreakdownRow[] };
}

const SurgeryDetails = () => {
	const surgeryData = useLoaderData() as SurgeryDetailsPayload;
	const { token } = useStateContext();
	const [ratings, setRatings] = useState(surgeryData.ratings);

	const updateRatingsState = (updatedBreakdown: RatingBreakdownRow[]) => {
		const totalStars = updatedBreakdown.reduce((sum, review) => sum + review.stars, 0);
		const count = updatedBreakdown.length;
		const average = count > 0 ? totalStars / count : 0;
		setRatings({
			...ratings,
			breakdown: updatedBreakdown,
			average,
			count,
		});
	};

	return (
		<Container>
			<Paper elevation={3} sx={{ padding: 3, margin: 2 }}>
				<Typography variant="h5" gutterBottom>
					{surgeryData.metadata.name}
					<Chip
						icon={<CheckCircle />}
						label={surgeryData.timeline.status}
						color="success"
						sx={{ ml: 2 }}
					/>
				</Typography>

				<Box mb={3}>
					<Grid2 container spacing={3}>
						<Grid2 size={{ md: 6 }}>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Hospital:</strong> {surgeryData.metadata.hospital}
							</Typography>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Department:</strong> {surgeryData.metadata.department}
							</Typography>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Lead Surgeon:</strong> Dr.{" "}
								{surgeryData.metadata.leadSurgeon}
							</Typography>
						</Grid2>
						<Grid2 size={{ md: 6 }}>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Equipment:</strong>
							</Typography>
							<Stack direction="row" spacing={1}>
								<Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
									{(surgeryData.metadata.surgeryEquipments ?? []).map(
										(equipment) => (
											<Tooltip
												key={equipment.id}
												title={equipment.equipment_name}
												arrow>
												<Chip
													sx={{
														height: 60,
														borderRadius: 1,
														borderColor: "divider",
														"& .MuiChip-avatar": {
															width: 48,
															height: 48,
															bgcolor: "primary.light",
														},
													}}
													avatar={
														<Avatar
															src={
																equipment.photo?.data
																	? convertImage(equipment.photo.data)
																	: undefined
															}>
															<MedicalServices />
														</Avatar>
													}
													label={
														<Box
															sx={{
																maxWidth: 120,
																whiteSpace: "nowrap",
																overflow: "hidden",
																textOverflow: "ellipsis",
															}}>
															{equipment.equipment_name}
														</Box>
													}
													variant="outlined"
												/>
											</Tooltip>
										)
									)}
								</Box>
							</Stack>
						</Grid2>
					</Grid2>
				</Box>

				<Divider sx={{ my: 2 }} />

				<Box mb={3}>
					<Typography variant="h6" gutterBottom>
						<AccessTime sx={{ verticalAlign: "middle", mr: 1 }} />
						Schedule
					</Typography>
					<Grid2 container spacing={3}>
						<Grid2 size={4}>
							<Typography>
								<strong>Date:</strong>{" "}
								{surgeryData.timeline.date?.split("T")[0] ?? "-"}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Time:</strong> {surgeryData.timeline.time ?? "-"}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Duration:</strong> {surgeryData.outcomes?.duration ?? "-"}{" "}
								mins
							</Typography>
						</Grid2>
					</Grid2>
				</Box>

				<Divider sx={{ my: 2 }} />

				<Box mb={3}>
					<Typography variant="h6" gutterBottom>
						<MedicalInformation sx={{ verticalAlign: "middle", mr: 1 }} />
						Medical Codes
					</Typography>
					<Grid2 container spacing={3}>
						<Grid2 size={6}>
							<Typography>
								<strong>CPT:</strong> {surgeryData.medicalCodes?.cpt ?? "-"}
							</Typography>
						</Grid2>
						<Grid2 size={6}>
							<Typography>
								<strong>ICD:</strong> {surgeryData.medicalCodes?.icd ?? "-"}
							</Typography>
						</Grid2>
					</Grid2>
				</Box>

				<Divider sx={{ my: 2 }} />

				<Box mb={3}>
					<Typography variant="h6" gutterBottom>
						<Person sx={{ verticalAlign: "middle", mr: 1 }} />
						Surgical Team
					</Typography>
					<List dense>
						{(surgeryData.team ?? []).map((member) => (
							<ListItem key={member.id}>
								<ListItemText
									primary={member.name}
									secondary={member.surgicalRole}
								/>
							</ListItem>
						))}
					</List>
				</Box>

				<Divider sx={{ my: 2 }} />

				<Box mb={3}>
					<Typography variant="h6" gutterBottom>
						<MonitorHeart sx={{ verticalAlign: "middle", mr: 1 }} />
						Patient & Outcomes
					</Typography>
					<Grid2 container spacing={3}>
						<Grid2 size={4}>
							<Typography>
								<strong>BMI:</strong> {surgeryData.patient?.bmi ?? "-"}
							</Typography>
							<Typography>
								<strong>Comorbidity:</strong>{" "}
								{(surgeryData.patient?.comorbidity ?? []).join(", ")}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Diagnosis:</strong>{" "}
								{surgeryData.patient?.diagnosis ?? "-"}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Discharge Status:</strong>{" "}
								{surgeryData.outcomes?.dischargeStatus?.replace("_", " ") ?? "-"}
							</Typography>
							<Typography>
								<strong>Result:</strong> {surgeryData.outcomes?.result ?? "-"}
							</Typography>
						</Grid2>
					</Grid2>
				</Box>

				<Divider sx={{ my: 2 }} />

				<RatingsSection
					surgeryData={{ ...surgeryData, ratings }}
					token={token}
					updateRatingsState={updateRatingsState}
				/>
			</Paper>
		</Container>
	);
};

export default SurgeryDetails;
