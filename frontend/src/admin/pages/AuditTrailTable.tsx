import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../api/queryClient";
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
	// The page is a query keyed by page and filters, so changing a filter is a new query rather than
	// a callback that reloads the table by hand.
	const auditQuery = useQuery({
		queryKey: [...queryKeys.audit(page), applied.action, applied.from, applied.to],
		queryFn: async () => {
			// GET /api/audit?action&from&to&page&pageSize. The old code called /admin/audit with
			// startDate/endDate, read { results, pagination }, and only fetched once all three
			// filters were set, so the screen was empty on arrival.
			const params: Record<string, string | number> = { page, pageSize: PAGE_SIZE };
			if (applied.action) params.action = applied.action;
			if (applied.from) params.from = new Date(`${applied.from}T00:00:00`).toISOString();
			if (applied.to) params.to = new Date(`${applied.to}T23:59:59`).toISOString();
			const { data } = await axiosClient.get<PagedAudit>("/audit", { params });
			return data;
		},
	});

	const rows = auditQuery.data?.items ?? [];
	const totalCount = auditQuery.data?.totalCount ?? 0;
	const totalPages = Math.max(1, auditQuery.data?.totalPages ?? 1);
	const loading = auditQuery.isPending;
	const loadError = auditQuery.error
		? getApiMessage(auditQuery.error, "The audit trail could not be loaded.")
		: null;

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
				onRetry={() => void auditQuery.refetch()}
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
