import { Add, Delete, Edit } from "@mui/icons-material";
import {
	Box,
	Button,
	Container,
	IconButton,
	Skeleton,
} from "@mui/material";
import { useState } from "react";
import { useLoaderData, useNavigate, useNavigation } from "react-router";
import { deleteSurgicalRole } from "../../services/apiSurgicalRole";
import type { SurgicalRole } from "../../types/api";
import { DataTable, PageHeader } from "../../components/layout";
import FeedbackForm from "./../../components/FeedbackForm";

const SurgicalRolePage = () => {
	const navigation = useNavigation();
	const navigate = useNavigate();
	// The loader answers { surgicalRoles } or { error }; the page used to hand that whole object to
	// the table as rows, which crashed the route on "t.map is not a function".
	const loaderData = useLoaderData() as
		| { surgicalRoles: SurgicalRole[] }
		| { error: string };

	const [surgicalRoles, setSurgicalRoles] = useState<SurgicalRole[]>(
		"surgicalRoles" in loaderData ? loaderData.surgicalRoles : []
	);
	const [feedback, setFeedback] = useState({
		message: "",
		error: "error" in loaderData ? loaderData.error : "",
	});
	const [deletingId, setDeletingId] = useState<number | null>(null);

	const isLoading = navigation.state === "loading";
	const isIdle = navigation.state === "idle";

	const handleDeleteRole = async (roleId: number) => {
		setDeletingId(roleId);
		const response = await deleteSurgicalRole(roleId);
		if ("error" in response) {
			setFeedback({ message: "", error: response.error });
			setDeletingId(null);
			return;
		}
		setFeedback({ message: response.message, error: "" });
		setSurgicalRoles((prev) => prev.filter((role) => role.id !== roleId));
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
			rows={surgicalRoles}
			getRowId={(role: SurgicalRole) => role.id}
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
