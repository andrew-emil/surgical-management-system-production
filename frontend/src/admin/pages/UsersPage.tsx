import { useCallback, useEffect, useState } from "react";
import {
	Alert,
	Box,
	Button,
	Container,
	MenuItem,
	Pagination,
	Paper,
	Select,
	Snackbar,
	Typography,
} from "@mui/material";

import { DataTable, PageHeader, type DataTableColumn } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** GET /api/users/list item. */
interface AdminUserRow {
	id: string;
	firstName?: string | null;
	lastName?: string | null;
	fullName?: string | null;
	email?: string | null;
	roleName?: string | null;
	affiliationName?: string | null;
	departmentName?: string | null;
	accountStatus?: string | null;
	lastLoginAt?: string | null;
}

/** GET /api/users/list answers PagedResult<AdminUserDto>. */
interface PagedUsers {
	items?: AdminUserRow[];
	page?: number;
	pageSize?: number;
	totalCount?: number;
	totalPages?: number;
}

/** GET /api/roles item, as far as this screen needs it. */
interface RoleRow {
	id: number;
	name: string;
}

const PAGE_SIZE = 20;

const displayName = (user: AdminUserRow) =>
	user.fullName || [user.firstName, user.lastName].filter(Boolean).join(" ") || "Unnamed";

const lastLogin = (value?: string | null) => {
	if (!value) return "Never";
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime()) ? "Never" : parsed.toLocaleDateString();
};

const UsersPage = () => {
	const [users, setUsers] = useState<AdminUserRow[]>([]);
	const [roles, setRoles] = useState<RoleRow[]>([]);
	const [page, setPage] = useState(1);
	const [totalCount, setTotalCount] = useState(0);
	const [totalPages, setTotalPages] = useState(1);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [savingId, setSavingId] = useState<string | null>(null);
	const [toast, setToast] = useState<{ message: string; severity: "success" | "error" } | null>(
		null
	);

	const load = useCallback(async () => {
		setLoading(true);
		setLoadError(null);
		try {
			const { data } = await axiosClient.get<PagedUsers>("/users/list", {
				params: { page, pageSize: PAGE_SIZE },
			});
			setUsers(data.items ?? []);
			setTotalCount(data.totalCount ?? 0);
			setTotalPages(Math.max(1, data.totalPages ?? 1));
		} catch (caught) {
			// A failed load is the table's error state with a retry, not a snackbar that fades
			// before the user can read it.
			setLoadError(getApiMessage(caught, "The user list could not be loaded."));
			setUsers([]);
			setTotalCount(0);
		} finally {
			setLoading(false);
		}
	}, [page]);

	useEffect(() => {
		void load();
	}, [load]);

	useEffect(() => {
		let active = true;
		axiosClient
			.get<RoleRow[]>("/roles")
			.then(({ data }) => {
				if (active) setRoles(Array.isArray(data) ? data : []);
			})
			.catch(() => {
				if (active) setRoles([]);
			});
		return () => {
			active = false;
		};
	}, []);

	const roleIdFor = (user: AdminUserRow) =>
		roles.find((role) => role.name === user.roleName)?.id ?? "";

	const changeRole = async (user: AdminUserRow, roleId: number) => {
		setSavingId(user.id);
		try {
			await axiosClient.patch(`/users/${user.id}/role`, { roleId });
			setToast({ message: `${displayName(user)} is now ${roles.find((r) => r.id === roleId)?.name ?? "in the new role"}.`, severity: "success" });
			await load();
		} catch (caught) {
			setToast({
				message: getApiMessage(caught, "The role could not be changed."),
				severity: "error",
			});
		} finally {
			setSavingId(null);
		}
	};

	const columns: Array<DataTableColumn<AdminUserRow>> = [
		{
			key: "name",
			header: "Name",
			render: (user) => displayName(user),
		},
		{ key: "email", header: "Email", render: (user) => user.email ?? "-" },
		{
			key: "role",
			header: "Role",
			render: (user) => (
				<Select
					size="small"
					value={roleIdFor(user)}
					displayEmpty
					disabled={savingId === user.id || roles.length === 0}
					inputProps={{ "aria-label": `Role for ${displayName(user)}` }}
					onChange={(event) => void changeRole(user, Number(event.target.value))}
					sx={{ minWidth: 150 }}>
					{roleIdFor(user) === "" && (
						<MenuItem value="" disabled>
							{user.roleName ?? "No role"}
						</MenuItem>
					)}
					{roles.map((role) => (
						<MenuItem key={role.id} value={role.id}>
							{role.name}
						</MenuItem>
					))}
				</Select>
			),
		},
		{
			key: "affiliation",
			header: "Affiliation",
			render: (user) => user.affiliationName ?? "N/A",
		},
		{
			key: "department",
			header: "Department",
			render: (user) => user.departmentName ?? "N/A",
		},
		{
			key: "status",
			header: "Status",
			render: (user) => user.accountStatus ?? "N/A",
		},
		{
			key: "lastLogin",
			header: "Last login",
			render: (user) => lastLogin(user.lastLoginAt),
		},
	];

	return (
		<Container>
			<Paper sx={{ padding: 3, marginTop: 2 }}>
				<PageHeader title="Users" subtitle="Accounts and their roles." />

				<DataTable
					columns={columns}
					rows={users}
					getRowId={(user) => user.id}
					loading={loading}
					error={loadError}
					onRetry={() => void load()}
					emptyMessage="No users to show."
					footer={
						// A pager over zero rows is a control that can only fail; it renders only when
						// there is more than one page of real rows.
						totalCount > 0 && totalPages > 1 ? (
							<Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
								<Pagination
									count={totalPages}
									page={page}
									onChange={(_event, next) => setPage(next)}
								/>
							</Box>
						) : (
							<Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
								{totalCount === 0 ? "" : `${totalCount} user${totalCount === 1 ? "" : "s"}`}
							</Typography>
						)
					}
				/>
			</Paper>

			<Snackbar
				open={toast !== null}
				autoHideDuration={4000}
				onClose={(_event, reason) => {
					if (reason !== "clickaway") setToast(null);
				}}>
				<Alert
					severity={toast?.severity ?? "success"}
					variant="filled"
					onClose={() => setToast(null)}
					action={
						<Button color="inherit" size="small" onClick={() => setToast(null)}>
							Close
						</Button>
					}>
					{toast?.message}
				</Alert>
			</Snackbar>
		</Container>
	);
};

export default UsersPage;
