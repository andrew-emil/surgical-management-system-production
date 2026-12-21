import {
	Alert,
	AlertTitle,
	Box,
	Button,
	Card,
	CardContent,
	Chip,
	Container,
	Divider,
	IconButton,
	List,
	ListItem,
	ListItemText,
	Paper,
	Rating,
	Skeleton,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from "@mui/material";
import { Add, Delete, Edit } from "@mui/icons-material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import axiosClient from "./../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** The old Node API's affiliation detail and team-performance shapes. */
interface DepartmentRow {
	id: number;
	name?: string;
}

interface AffiliationDetail {
	name?: string;
	institution_type?: string;
	address?: string;
	city?: string;
	country?: string;
	departments?: DepartmentRow[];
}

interface TeamPerformanceRow {
	doctorName?: string;
	avg_surgeries?: number;
	avg_rating?: number;
}

interface AffiliationDetailsProps {
	affiliationId?: string | null;
}

const AffiliationDetails = ({ affiliationId }: AffiliationDetailsProps = {}) => {
	const navigate = useNavigate();
	const [affiliation, setAffiliation] = useState<AffiliationDetail | null>(null);
	const [loading, setLoading] = useState(true);
	const [buttonLoading, setButtonLoading] = useState(false);
	const [teams, setTeams] = useState<TeamPerformanceRow[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [message, setMessage] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		if (!affiliationId) {
			setLoading(false);
			return;
		}

		const fetchAllData = async () => {
			try {
				const [affiliationResponse, performanceResponse] = await Promise.all([
					axiosClient.get<AffiliationDetail>(`affiliation/${affiliationId}`),
					axiosClient.get<{ teams?: TeamPerformanceRow[] }>(
						`admin/dashboard/team-performance/${affiliationId}`
					),
				]);

				if (!active) return;
				setAffiliation(affiliationResponse.data);
				setTeams(performanceResponse.data.teams ?? []);
			} catch (caught) {
				if (active)
					setError(
						getApiMessage(caught, "The affiliation could not be loaded.")
					);
			} finally {
				if (active) setLoading(false);
			}
		};

		void fetchAllData();

		return () => {
			active = false;
		};
	}, [affiliationId]);

	const handleDeleteDepartment = async (departmentId: number) => {
		setButtonLoading(true);
		setMessage(null);
		setError(null);

		try {
			await axiosClient.delete(`/departments/${departmentId}`);
			// Keep the other departments: the old filter compared with === and dropped them all.
			setAffiliation((prev) =>
				prev
					? {
							...prev,
							departments: (prev.departments ?? []).filter(
								(department) => department.id !== departmentId
							),
						}
					: prev
			);
			setMessage("department deleted successfully");
		} catch (caught) {
			setError(getApiMessage(caught, "The department could not be deleted."));
		} finally {
			setButtonLoading(false);
		}
	};

	if (loading) {
		return (
			<Container sx={{ mt: 4 }}>
				<Skeleton variant="rounded" height={400} />
				<Skeleton variant="rounded" height={300} sx={{ mt: 2 }} />
			</Container>
		);
	}

	if (!affiliationId || !affiliation) {
		return (
			<Container sx={{ mt: 4 }}>
				<Alert severity="info">
					<AlertTitle>No affiliation selected</AlertTitle>
					Open this page from the affiliation list.
				</Alert>
			</Container>
		);
	}

	return (
		<Container sx={{ marginY: "1rem" }}>
			<Card elevation={3} sx={{ mb: 4 }}>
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
				<CardContent>
					<Box
						sx={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
						}}>
						<Typography variant="h4" gutterBottom>
							{affiliation.name}
						</Typography>
						<Chip
							label={affiliation.institution_type}
							color="primary"
							variant="outlined"
						/>
					</Box>

					<Divider sx={{ my: 2 }} />

					<Typography variant="body1" gutterBottom>
						{affiliation.address}
					</Typography>
					<Typography variant="body1" gutterBottom>
						{affiliation.city}, {affiliation.country}
					</Typography>

					<Divider sx={{ my: 2 }} />

					<Box
						sx={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
						}}>
						<Typography variant="h6">Departments</Typography>
						<Button
							variant="outlined"
							startIcon={<Add />}
							onClick={() =>
								navigate(`/admin/add-department?id=${affiliationId}`)
							}
							disabled={buttonLoading}>
							Add Department
						</Button>
					</Box>

					<List>
						{(affiliation.departments ?? []).map((department) => (
							<ListItem
								key={department.id}
								secondaryAction={
									<>
										<IconButton
											edge="end"
											aria-label="edit"
											onClick={() =>
												navigate(`/admin/edit-department`, {
													state: { department },
												})
											}
											sx={{ mr: 1 }}
											disabled={buttonLoading}>
											<Edit />
										</IconButton>
										<IconButton
											edge="end"
											aria-label="delete"
											onClick={() =>
												void handleDeleteDepartment(department.id)
											}
											disabled={buttonLoading}>
											<Delete sx={{ color: "red" }} />
										</IconButton>
									</>
								}>
								<ListItemText primary={department.name} />
							</ListItem>
						))}
					</List>
				</CardContent>
			</Card>

			<Card elevation={3}>
				<CardContent>
					<Typography variant="h5" gutterBottom>
						Team Performance Metrics
					</Typography>

					<TableContainer component={Paper}>
						<Table>
							<TableHead>
								<TableRow>
									<TableCell>Doctor Name</TableCell>
									<TableCell align="right">Average Surgeries</TableCell>
									<TableCell align="right">Average Rating</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{teams.map((team) => (
									<TableRow key={team.doctorName}>
										<TableCell>{team.doctorName}</TableCell>
										<TableCell align="right">
											{team.avg_surgeries ?? "N/A"}
										</TableCell>
										<TableCell align="right">
											<Typography variant="h5">
												{team.avg_rating ?? "N/A"}
											</Typography>
											<Rating
												value={team.avg_rating ?? 0}
												precision={0.5}
												readOnly
												size="large"
											/>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>

					{teams.length === 0 && (
						<Typography variant="body1" sx={{ mt: 2, textAlign: "center" }}>
							No performance data available
						</Typography>
					)}
				</CardContent>
			</Card>
		</Container>
	);
};

export default AffiliationDetails;
