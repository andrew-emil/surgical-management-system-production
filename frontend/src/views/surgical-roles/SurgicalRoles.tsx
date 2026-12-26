import { Add, Delete, Edit } from "@mui/icons-material";
import {
	Box,
	Button,
	Container,
	IconButton,
	Skeleton,
} from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteSurgicalRole, fetchSurgicalRoles } from "../../services/apiSurgicalRole";
import { queryKeys } from "../../api/queryClient";
import type { SurgicalRole } from "../../types/api";
import { DataTable, PageHeader } from "../../components/layout";
import FeedbackForm from "./../../components/FeedbackForm";

const SurgicalRolePage = () => {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	// The list is a React Query: the route has no loader, and a delete invalidates the query rather
	// than patching state the server would disagree with on the next load.
	const rolesQuery = useQuery({
		queryKey: queryKeys.surgicalRoles,
		queryFn: async () => {
			const result = await fetchSurgicalRoles();
			if ("error" in result) throw new Error(result.error);
			return result.surgicalRoles;
		},
	});

	const [feedback, setFeedback] = useState({ message: "", error: "" });
	const [deletingId, setDeletingId] = useState<number | null>(null);

	const isLoading = rolesQuery.isPending;
	const isIdle = !rolesQuery.isFetching;

	const handleDeleteRole = async (roleId: number) => {
		setDeletingId(roleId);
		const response = await deleteSurgicalRole(roleId);
		if ("error" in response) {
			setFeedback({ message: "", error: response.error });
			setDeletingId(null);
			return;
		}
		setFeedback({ message: response.message, error: "" });
		await queryClient.invalidateQueries({ queryKey: queryKeys.surgicalRoles });
		setDeletingId(null);
	};

	const handleEditRole = (role: SurgicalRole) => {
		navigate(
			`/surgical-roles/edit?id=${role.id}&name=${encodeURIComponent(role.name)}`
		);
	};

	const handleAddRole = () => {
		navigate("/surgical-roles/add");
	};

	const renderRolesList = () => (
		<DataTable
			columns={[
				{ key: "name", header: "Name", render: (role: SurgicalRole) => role.name },
				{
					key: "actions",
					header: "Actions",
					align: "right",
					render: (role: SurgicalRole) => (
						<>
							<IconButton
								edge="end"
								onClick={() => handleEditRole(role)}
								aria-label={`Edit ${role.name}`}
								disabled={!isIdle || deletingId !== null}>
								<Edit color="primary" />
							</IconButton>
							<IconButton
								edge="end"
								onClick={() => handleDeleteRole(role.id)}
								aria-label={`Delete ${role.name}`}
								disabled={!isIdle || deletingId !== null}>
								<Delete color="error" />
							</IconButton>
						</>
					),
				},
			]}
			rows={rolesQuery.data ?? []}
			getRowId={(role: SurgicalRole) => role.id}
			error={rolesQuery.error?.message ?? null}
			onRetry={() => void rolesQuery.refetch()}
			emptyMessage="No surgical roles were found."
		/>
	);

	if (isLoading) {
		return (
			<Container>
				<Skeleton height={400} />
			</Container>
		);
	}

	return (
		<Container maxWidth="lg">
			<Box
				display="flex"
				justifyContent="space-between"
				alignItems="center"
				mb={2}
				mt={4}>
				<FeedbackForm actionData={feedback} />
				<PageHeader title="Surgical roles" />
				<Button
					variant="contained"
					color="primary"
					startIcon={<Add />}
					onClick={handleAddRole}>
					Add Surgical Role
				</Button>
			</Box>

			{renderRolesList()}
		</Container>
	);
};

export default SurgicalRolePage;
