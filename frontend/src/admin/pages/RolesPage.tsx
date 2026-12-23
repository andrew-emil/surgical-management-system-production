import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../api/queryClient";
import { Alert, Box, Button, Container, IconButton, Snackbar } from "@mui/material";
import { Add, Delete, Edit } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";

import { DataTable, PageHeader, type DataTableColumn } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** GET /api/roles item (RoleResponseDto), as far as this screen needs it. */
interface RoleRow {
	id: number;
	name: string;
	description?: string | null;
	hierarchyLevel?: number;
	isSystemRole?: boolean;
	parent?: { id: number; name: string } | null;
	trainingRequirements?: Array<{ id: number; procedureName: string; requiredCount: number }>;
}

/** The admin shell may pass its own navigate; the router mounts the page bare. */
interface RolesPageProps {
	navigate?: (path: string) => void;
	setSelectedRoleId?: (id: string) => void;
}

const RolesPage = ({ navigate: navigateProp }: RolesPageProps = {}) => {
	const routerNavigate = useNavigate();
	const navigate = navigateProp ?? ((path: string) => routerNavigate(path));
	const [deletingId, setDeletingId] = useState<number | null>(null);
	const [toast, setToast] = useState<{ message: string; severity: "success" | "error" } | null>(
		null
	);

	// The list is a React Query: a delete invalidates it instead of reloading through a callback.
	const queryClient = useQueryClient();
	const rolesQuery = useQuery({
		queryKey: queryKeys.roles,
		queryFn: async () => {
			// The API answers a bare array; the old code read `data.data` and drew nothing.
			const { data } = await axiosClient.get<RoleRow[] | { data?: RoleRow[] }>("/roles");
			return Array.isArray(data) ? data : (data.data ?? []);
		},
	});
	const roles = rolesQuery.data ?? [];
	const loading = rolesQuery.isPending;
	const loadError = rolesQuery.error
		? getApiMessage(rolesQuery.error, "The roles could not be loaded.")
		: null;

	const load = () => queryClient.invalidateQueries({ queryKey: queryKeys.roles });

	const handleDelete = async (role: RoleRow) => {
		setDeletingId(role.id);
		try {
			await axiosClient.delete(`/roles/${role.id}`);
			setToast({ message: `${role.name} was deleted.`, severity: "success" });
			await load();
		} catch (caught) {
			setToast({
				message: getApiMessage(caught, "The role could not be deleted."),
				severity: "error",
			});
		} finally {
			setDeletingId(null);
		}
	};

	const columns: Array<DataTableColumn<RoleRow>> = [
		{ key: "name", header: "Role", render: (role) => role.name },
		{
			key: "description",
			header: "Description",
			render: (role) => role.description || "N/A",
		},
		{
			key: "level",
			header: "Level",
			align: "right",
			render: (role) => role.hierarchyLevel ?? "N/A",
		},
		{ key: "parent", header: "Parent", render: (role) => role.parent?.name ?? "None" },
		{
			key: "requirements",
			header: "Requirements",
			align: "right",
			render: (role) => role.trainingRequirements?.length ?? 0,
		},
		{
			key: "actions",
			header: "Actions",
			align: "center",
			render: (role) => (
				<Box sx={{ display: "flex", gap: 1, justifyContent: "center" }}>
					<IconButton
						aria-label={`Edit ${role.name}`}
						onClick={() => navigate(`/admin/roles/edit?id=${role.id}`)}>
						<Edit color="primary" />
					</IconButton>
					<IconButton
						aria-label={`Delete ${role.name}`}
						disabled={deletingId === role.id}
						onClick={() => void handleDelete(role)}>
						<Delete color="error" />
					</IconButton>
				</Box>
			),
		},
	];

	return (
		<Container maxWidth="lg">
			<Box sx={{ mt: 4, mb: 2 }}>
				<PageHeader
					title="Roles"
					subtitle="The clinical hierarchy and what each role requires."
					actions={
						<Button
							variant="contained"
							startIcon={<Add />}
							onClick={() => navigate("/admin/roles/add-role")}>
							Add Role
						</Button>
					}
				/>
			</Box>

			<DataTable
				columns={columns}
				rows={roles}
				getRowId={(role) => role.id}
				loading={loading}
				error={loadError}
				onRetry={() => void load()}
				emptyMessage="No roles to show."
			/>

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

export default RolesPage;
