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
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../api/queryClient";
import { useNavigate, useSearchParams } from "react-router-dom";

import axiosClient from "./../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** The old Node API's affiliation detail and team-performance shapes. */
interface DepartmentRow {
	id: number;
	name?: string;
}

interface AffiliationDetail {
	id?: number;
	name?: string;
	institutionType?: string;
	address?: string;
	city?: string;
	country?: string;
	logoUrl?: string | null;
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

const AffiliationDetails = ({ affiliationId: affiliationIdProp }: AffiliationDetailsProps = {}) => {
	const navigate = useNavigate();
	// The router mounts this page bare, so the id comes from the query the list navigates to.
	const [searchParams] = useSearchParams();
	const affiliationId = affiliationIdProp ?? searchParams.get("id");
	const [buttonLoading, setButtonLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [message, setMessage] = useState<string | null>(null);

	// One query for the affiliation, which carries its departments; deleting a department
	// invalidates it rather than editing a local copy of the record.
	const queryClient = useQueryClient();
	const affiliationQuery = useQuery({
		queryKey: queryKeys.affiliation(affiliationId ? Number(affiliationId) : null),
		// GET /api/affiliations/{id} is the live surface (departments included).
		// /admin/dashboard/team-performance/{id} has no endpoint in the .NET API, so there is no
		// team data to load: the section below says so instead of showing an empty table.
		queryFn: async () => {
			const { data } = await axiosClient.get<AffiliationDetail>(
				`/affiliations/${affiliationId}`
			);
			return data;
		},
		enabled: Boolean(affiliationId),
	});

	const affiliation = affiliationQuery.data ?? null;
	const teams: TeamPerformanceRow[] = [];
	const loading = Boolean(affiliationId) && affiliationQuery.isPending;
	const loadError = affiliationQuery.error
		? getApiMessage(affiliationQuery.error, "The affiliation could not be loaded.")
		: null;

	const handleDeleteDepartment = async (departmentId: number) => {
		setButtonLoading(true);
		setMessage(null);
		setError(null);

		try {
			await axiosClient.delete(`/departments/${departmentId}`);
			await queryClient.invalidateQueries({
				queryKey: queryKeys.affiliation(affiliationId ? Number(affiliationId) : null),
			});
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
				{(error || loadError) && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{error ?? loadError}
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
							label={affiliation.institutionType}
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
											<Delete sx={{ color: "error.main" }} />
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
							Team performance has no API behind it yet, so there is nothing to show here.
						</Typography>
					)}
				</CardContent>
			</Card>
		</Container>
	);
};

export default AffiliationDetails;
