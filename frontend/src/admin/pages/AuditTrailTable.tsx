import { useCallback, useEffect, useState } from "react";
import {
	Alert,
	Box,
	Button,
	Container,
	FormControl,
	InputLabel,
	MenuItem,
	Pagination,
	Paper,
	Select,
	Skeleton,
	Snackbar,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
} from "@mui/material";

import { PageHeader } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

const DEFAULT_PAGE = 1;
const ALLOWED_ACTIONS = [
	"Login",
	"Signup",
	"Verify",
	"INSERT",
	"UPDATE",
	"DELETE",
	"Daily cleanup",
];

/** The audit row the old Node API returned. No .NET endpoint yet (the entity exists). */
interface AuditRow {
	id: string;
	timestamp?: string;
	userId?: string;
	action?: string;
	entityName?: string;
	entityId?: string;
	ipAddress?: string;
	userAgent?: string;
}

interface AuditResponse {
	results?: AuditRow[];
	pagination?: { totalPages?: number };
}

interface SnackbarState {
	open: boolean;
	message: string;
	severity: "success" | "error";
}

const AuditTrailTable = () => {
	const [query, setQuery] = useState({
		action: "",
		startDate: "",
		endDate: "",
	});
	const [page, setPage] = useState(DEFAULT_PAGE);
	const [data, setData] = useState<AuditRow[]>([]);
	const [totalPages, setTotalPages] = useState(1);
	const [loading, setLoading] = useState(false);
	const [snackbar, setSnackbar] = useState<SnackbarState>({
		open: false,
		message: "",
		severity: "success",
	});

	const handleCloseSnackbar = () => {
		setSnackbar((prev) => ({ ...prev, open: false }));
	};

	const fetchData = useCallback(async () => {
		const params = new URLSearchParams();
		if (query.action) params.append("action", query.action);
		if (query.startDate) params.append("startDate", query.startDate);
		if (query.endDate) params.append("endDate", query.endDate);
		params.append("page", String(page));

		try {
			const { data: body } = await axiosClient.get<AuditResponse>(
				`/admin/audit?${params.toString()}`
			);

			setData(body.results ?? []);
			setTotalPages(body.pagination?.totalPages ?? 1);
		} catch (caught) {
			setSnackbar({
				open: true,
				message: getApiMessage(caught, "The audit trail could not be loaded."),
				severity: "error",
			});
		} finally {
			setLoading(false);
		}
	}, [page, query.action, query.endDate, query.startDate]);

	useEffect(() => {
		if (!query.action || !query.startDate || !query.endDate) return;
		void fetchData();
	}, [fetchData, page, query.action, query.endDate, query.startDate]);

	const handleSearch = () => {
		setLoading(true);
		setPage(DEFAULT_PAGE);
		void fetchData();
	};

	// TextFields and the Select both report { name, value }; the Select's event type differs, so
	// the handler takes the part it actually uses.
	const handleInputChange = (event: { target: { name: string; value: string } }) => {
		const { name, value } = event.target;
		setQuery((prev) => ({ ...prev, [name]: value }));
	};

	if (loading) {
		return (
			<Container>
				<Skeleton height={400} />
			</Container>
		);
	}

	return (
		<Container>
			<PageHeader title="Audit trail" subtitle="What changed, by whom, and from where." />
			<Box>
				<Stack
					direction={{ xs: "column", sm: "row" }}
					spacing={2}
					flexWrap="wrap"
					sx={{
						overflowX: "auto",
						margin: "1rem",
						gap: "1rem",
						padding: "1rem",
					}}>
					<FormControl fullWidth sx={{ maxWidth: { sm: 160 } }}>
						<InputLabel id="action-select-label">Action</InputLabel>
						<Select
							sx={{ width: "8rem" }}
							labelId="action-select-label"
							id="action-select"
							name="action"
							value={query.action}
							label="Action"
							onChange={handleInputChange}>
							<MenuItem value="">
								<em>None</em>
							</MenuItem>
							{ALLOWED_ACTIONS.map((action) => (
								<MenuItem key={action} value={action}>
									{action}
								</MenuItem>
							))}
						</Select>
					</FormControl>

					<TextField
						label="Start Date"
						name="startDate"
						type="date"
						value={query.startDate}
						onChange={handleInputChange}
						slotProps={{ inputLabel: { shrink: true } }}
						sx={{ maxWidth: { sm: 180 } }}
					/>
					<TextField
						label="End Date"
						name="endDate"
						type="date"
						value={query.endDate}
						onChange={handleInputChange}
						slotProps={{ inputLabel: { shrink: true } }}
						sx={{ maxWidth: { sm: 180 } }}
					/>
					<Button
						variant="contained"
						onClick={handleSearch}
						sx={{ maxWidth: { sm: "auto" } }}>
						Search
					</Button>
				</Stack>

				<TableContainer component={Paper}>
					<Table>
						<TableHead>
							<TableRow>
								<TableCell>Timestamp</TableCell>
								<TableCell>User ID</TableCell>
								<TableCell>Action</TableCell>
								<TableCell>Entity Name</TableCell>
								<TableCell>Entity ID</TableCell>
								<TableCell>IP Address</TableCell>
								<TableCell>User Agent</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data.length > 0 ? (
								data.map((row) => (
									<TableRow key={row.id}>
										<TableCell>
											{row.timestamp
												? new Date(row.timestamp).toLocaleString()
												: "-"}
										</TableCell>
										<TableCell>{row.userId}</TableCell>
										<TableCell>{row.action}</TableCell>
										<TableCell>{row.entityName}</TableCell>
										<TableCell>{row.entityId}</TableCell>
										<TableCell>{row.ipAddress}</TableCell>
										<TableCell>{row.userAgent}</TableCell>
									</TableRow>
								))
							) : (
								<TableRow>
									<TableCell colSpan={7} align="center">
										No audit records found.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>

				<Box display="flex" justifyContent="center" mt={2}>
					<Pagination
						count={totalPages}
						page={page}
						onChange={(_event, value) => setPage(value)}
						color="primary"
					/>
				</Box>
			</Box>
			<Snackbar
				open={snackbar.open}
				autoHideDuration={3000}
				onClose={handleCloseSnackbar}>
				<Alert
					onClose={handleCloseSnackbar}
					severity={snackbar.severity}
					sx={{ width: "100%" }}>
					{snackbar.message}
				</Alert>
			</Snackbar>
		</Container>
	);
};

export default AuditTrailTable;
