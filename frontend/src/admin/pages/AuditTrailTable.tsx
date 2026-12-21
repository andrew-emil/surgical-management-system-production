import { useCallback, useEffect, useState } from "react";
import {
	Box,
	Button,
	Container,
	FormControl,
	InputLabel,
	MenuItem,
	Pagination,
	Select,
	Stack,
	TextField,
} from "@mui/material";

import { DataTable, PageHeader, type DataTableColumn } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** The values the API accepts for ?action (AuditAction names, from the API's own 400 message). */
const ALLOWED_ACTIONS = [
	"Login",
	"LoginFailed",
	"Logout",
	"TokenRefreshed",
	"TokenReuseDetected",
	"Signup",
	"VerifyOtp",
	"PasswordReset",
	"Insert",
	"Update",
	"Delete",
	"Approve",
	"Reject",
	"Export",
	"DailyCleanup",
];

/** GET /api/audit item (AuditEntryDto). */
interface AuditRow {
	id: number;
	createdAt?: string;
	actorEmail?: string | null;
	actorRole?: string | null;
	action?: string;
	entityName?: string;
	entityId?: string | null;
	ipAddress?: string | null;
	userAgent?: string | null;
}

interface PagedAudit {
	items?: AuditRow[];
	page?: number;
	pageSize?: number;
	totalCount?: number;
	totalPages?: number;
}

const PAGE_SIZE = 20;

const AuditTrailTable = () => {
	const [query, setQuery] = useState({ action: "", from: "", to: "" });
	const [applied, setApplied] = useState({ action: "", from: "", to: "" });
	const [page, setPage] = useState(1);
	const [rows, setRows] = useState<AuditRow[]>([]);
	const [totalCount, setTotalCount] = useState(0);
	const [totalPages, setTotalPages] = useState(1);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setLoadError(null);
		try {
			// GET /api/audit?action&from&to&page&pageSize. The old code called /admin/audit with
			// startDate/endDate, read { results, pagination }, and only fetched once all three
			// filters were set, so the screen was empty on arrival.
			const params: Record<string, string | number> = { page, pageSize: PAGE_SIZE };
			if (applied.action) params.action = applied.action;
			if (applied.from) params.from = new Date(`${applied.from}T00:00:00`).toISOString();
			if (applied.to) params.to = new Date(`${applied.to}T23:59:59`).toISOString();
			const { data } = await axiosClient.get<PagedAudit>("/audit", { params });
			setRows(data.items ?? []);
			setTotalCount(data.totalCount ?? 0);
			setTotalPages(Math.max(1, data.totalPages ?? 1));
		} catch (caught) {
			setLoadError(getApiMessage(caught, "The audit trail could not be loaded."));
			setRows([]);
			setTotalCount(0);
		} finally {
			setLoading(false);
		}
	}, [applied, page]);

	useEffect(() => {
		void load();
	}, [load]);

	const columns: Array<DataTableColumn<AuditRow>> = [
		{
			key: "createdAt",
			header: "When",
			render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString() : "-"),
		},
		{
			key: "actor",
			header: "Actor",
			render: (row) =>
				row.actorEmail ? `${row.actorEmail}${row.actorRole ? ` (${row.actorRole})` : ""}` : "-",
		},
		{ key: "action", header: "Action", render: (row) => row.action ?? "-" },
		{
			key: "entity",
			header: "Entity",
			render: (row) =>
				`${row.entityName ?? "-"}${row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ""}`,
		},
		{ key: "ip", header: "IP", render: (row) => row.ipAddress ?? "-" },
		{
			key: "agent",
			header: "User agent",
			render: (row) => (
				<Box component="span" sx={{ display: "inline-block", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "bottom" }}>
					{row.userAgent ?? "-"}
				</Box>
			),
		},
	];

	return (
		<Container>
			<PageHeader title="Audit trail" subtitle="What changed, by whom, and from where." />

			<Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ my: 2 }}>
				<FormControl sx={{ minWidth: 180 }}>
					<InputLabel id="audit-action-label">Action</InputLabel>
					<Select
						labelId="audit-action-label"
						label="Action"
						value={query.action}
						onChange={(event) => setQuery((prev) => ({ ...prev, action: event.target.value }))}>
						<MenuItem value="">
							<em>Any</em>
						</MenuItem>
						{ALLOWED_ACTIONS.map((action) => (
							<MenuItem key={action} value={action}>
								{action}
							</MenuItem>
						))}
					</Select>
				</FormControl>
				<TextField
					label="From"
					type="date"
					value={query.from}
					onChange={(event) => setQuery((prev) => ({ ...prev, from: event.target.value }))}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="To"
					type="date"
					value={query.to}
					onChange={(event) => setQuery((prev) => ({ ...prev, to: event.target.value }))}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<Button
					variant="contained"
					onClick={() => {
						setPage(1);
						setApplied(query);
					}}>
					Search
				</Button>
				<Button
					variant="text"
					onClick={() => {
						setQuery({ action: "", from: "", to: "" });
						setPage(1);
						setApplied({ action: "", from: "", to: "" });
					}}>
					Clear
				</Button>
			</Stack>

			<DataTable
				columns={columns}
				rows={rows}
				getRowId={(row) => row.id}
				loading={loading}
				error={loadError}
				onRetry={() => void load()}
				emptyMessage="No audit records match these filters."
				footer={
					totalCount > 0 && totalPages > 1 ? (
						<Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
							<Pagination count={totalPages} page={page} onChange={(_e, next) => setPage(next)} />
						</Box>
					) : undefined
				}
			/>
		</Container>
	);
};

export default AuditTrailTable;
