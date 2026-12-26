import {
	AccessTime,
	CheckCircle,
	MedicalInformation,
	MedicalServices,
	MonitorHeart,
	Person,
} from "@mui/icons-material";
import {
	Alert,
	Box,
	Chip,
	Container,
	Divider,
	Grid2,
	List,
	ListItem,
	ListItemText,
	Paper,
	Skeleton,
	Stack,
	Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchSurgeryDetails } from "../../services/apiSurgery";
import { queryKeys } from "../../api/queryClient";

import RatingsSection from "./../../components/surgery/RatingSection";

/** GET /api/surgeries/{id}, the shape the details screen draws. */
interface SurgeryDetailDto {
	id: string;
	title: string;
	status: string;
	scheduledStartAt: string;
	scheduledEndAt: string;
	affiliationId: number;
	affiliationName: string;
	departmentId: number;
	departmentName: string;
	procedureTypeId: number;
	procedureTypeName: string;
	leadSurgeonId: string;
	leadSurgeonName: string;
	cptCode: string;
	icdCode: string;
	estimatedBloodLossMl: number | null;
	bloodProductsUsed: string | null;
	patientReferenceCode: string | null;
	patientBmi: number | null;
	patientComorbidities: string[];
	primaryDiagnosis: string | null;
	totalSlots: number;
	approvedTeamCount: number;
	openSlotsCount: number;
	averageRating: number;
	ratingCount: number;
	team: Array<{
		id: string;
		doctorId: string;
		doctorName: string;
		surgicalRoleName: string;
		participationStatus: string;
		joinedAt: string;
	}>;
	outcome: {
		surgicalTimeMinutes: number;
		outcome: string;
		dischargeStatus: string;
		dischargedAt: string | null;
		complications: string[];
		complicationNotes: string | null;
		caseNotes: string | null;
		recordedByName: string;
		updatedAt: string;
	} | null;
	equipment: Array<{ surgicalEquipmentId: number; name: string; quantity: number }>;
	pendingRequestCount: number;
	rowVersion: number;
}

interface RatingBreakdownRow {
	id: string;
	stars: number;
	[key: string]: unknown;
}

const formatDateTime = (iso: string) => {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "-";
	return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
	})}`;
};

const SurgeryDetails = () => {
	const { surgeryId } = useParams();
	// A React Query now: the route has no loader, so the screen owns its loading and error states.
	const surgeryQuery = useQuery({
		queryKey: queryKeys.surgery(surgeryId),
		queryFn: () => fetchSurgeryDetails(surgeryId ?? ""),
		enabled: Boolean(surgeryId),
	});
	const surgeryData = surgeryQuery.data as SurgeryDetailDto | undefined;

	const [ratings, setRatings] = useState({
		average: 0,
		count: 0,
		breakdown: [] as RatingBreakdownRow[],
	});

	useEffect(() => {
		if (!surgeryData) return;
		setRatings((prev) =>
			prev.breakdown.length > 0
				? prev
				: { average: surgeryData.averageRating, count: surgeryData.ratingCount, breakdown: [] }
		);
	}, [surgeryData]);

	const updateRatingsState = (updatedBreakdown: RatingBreakdownRow[]) => {
		const totalStars = updatedBreakdown.reduce((sum, review) => sum + review.stars, 0);
		const count = updatedBreakdown.length;
		setRatings({
			average: count > 0 ? totalStars / count : 0,
			count,
			breakdown: updatedBreakdown,
		});
	};

	if (surgeryQuery.isPending) {
		return (
			<Container sx={{ py: 4 }}>
				<Skeleton variant="rounded" height={320} />
			</Container>
		);
	}

	if (!surgeryData?.id) {
		return (
			<Container sx={{ py: 4 }}>
				<Alert severity="error">
					{surgeryQuery.error?.message ?? "This surgery could not be loaded."}
				</Alert>
			</Container>
		);
	}

	return (
		<Container>
			<Paper elevation={3} sx={{ padding: 3, margin: 2 }}>
				<Typography variant="h5" gutterBottom>
					{surgeryData.title}
					<Chip
						icon={<CheckCircle />}
						label={surgeryData.status}
						color={surgeryData.status === "Completed" ? "success" : "primary"}
						sx={{ ml: 2 }}
					/>
				</Typography>

				<Box mb={3}>
					<Grid2 container spacing={3}>
						<Grid2 size={{ md: 6 }}>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Hospital:</strong> {surgeryData.affiliationName}
							</Typography>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Department:</strong> {surgeryData.departmentName}
							</Typography>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Procedure:</strong> {surgeryData.procedureTypeName}
							</Typography>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Lead Surgeon:</strong> {surgeryData.leadSurgeonName}
							</Typography>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Slots:</strong> {surgeryData.approvedTeamCount} approved,{" "}
								{surgeryData.openSlotsCount} open of {surgeryData.totalSlots}
							</Typography>
						</Grid2>
						<Grid2 size={{ md: 6 }}>
							<Typography variant="subtitle1" gutterBottom>
								<strong>Equipment:</strong>
							</Typography>
							<Stack direction="row" spacing={1}>
								<Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
									{surgeryData.equipment.length === 0 && (
										<Typography variant="body2" color="text.secondary">
											None assigned.
										</Typography>
									)}
									{surgeryData.equipment.map((equipment) => (
										<Chip
											key={equipment.surgicalEquipmentId}
											icon={<MedicalServices />}
											label={`${equipment.name} x${equipment.quantity}`}
											variant="outlined"
										/>
									))}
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
								<strong>Starts:</strong> {formatDateTime(surgeryData.scheduledStartAt)}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Ends:</strong> {formatDateTime(surgeryData.scheduledEndAt)}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Duration:</strong>{" "}
								{surgeryData.outcome?.surgicalTimeMinutes ?? "-"} mins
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
								<strong>CPT:</strong> {surgeryData.cptCode || "-"}
							</Typography>
						</Grid2>
						<Grid2 size={6}>
							<Typography>
								<strong>ICD:</strong> {surgeryData.icdCode || "-"}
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
						{surgeryData.team.length === 0 && (
							<Typography variant="body2" color="text.secondary">
								No team members yet.{" "}
								{surgeryData.pendingRequestCount > 0
									? `${surgeryData.pendingRequestCount} request(s) pending.`
									: ""}
							</Typography>
						)}
						{surgeryData.team.map((member) => (
							<ListItem key={member.id}>
								<ListItemText
									primary={member.doctorName}
									secondary={`${member.surgicalRoleName} - ${member.participationStatus}`}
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
								<strong>BMI:</strong> {surgeryData.patientBmi ?? "-"}
							</Typography>
							<Typography>
								<strong>Comorbidity:</strong>{" "}
								{surgeryData.patientComorbidities.join(", ") || "-"}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Diagnosis:</strong> {surgeryData.primaryDiagnosis ?? "-"}
							</Typography>
						</Grid2>
						<Grid2 size={4}>
							<Typography>
								<strong>Discharge Status:</strong>{" "}
								{surgeryData.outcome?.dischargeStatus?.replace("_", " ") ?? "-"}
							</Typography>
							<Typography>
								<strong>Result:</strong> {surgeryData.outcome?.outcome ?? "-"}
							</Typography>
						</Grid2>
					</Grid2>
				</Box>

				<Divider sx={{ my: 2 }} />

				<RatingsSection
					surgeryData={{
						id: surgeryData.id,
						leadSurgeonId: surgeryData.leadSurgeonId,
						team: surgeryData.team,
						ratings: {
							average: ratings.average,
							count: ratings.count,
							breakdown: ratings.breakdown,
						},
					}}
					updateRatingsState={updateRatingsState}
				/>
			</Paper>
		</Container>
	);
};

export default SurgeryDetails;
