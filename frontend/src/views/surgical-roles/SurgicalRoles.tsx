import { Add, Delete, Edit } from "@mui/icons-material";
import {
	Box,
	Button,
	Container,
	IconButton,
	List,
	ListItem,
	ListItemText,
	Paper,
	Skeleton,
	Typography,
} from "@mui/material";
import { useState } from "react";
import { useLoaderData, useNavigate, useNavigation } from "react-router";
import { deleteSurgicalRole } from "../../services/apiSurgicalRole";
import type { SurgicalRole } from "../../types/api";
import FeedbackForm from "./../../components/FeedbackForm";

const SurgicalRolePage = () => {
	const navigation = useNavigation();
	const navigate = useNavigate();
	const initialSurgicalRoles = useLoaderData();

	const [surgicalRoles, setSurgicalRoles] = useState(initialSurgicalRoles);
	const [feedback, setFeedback] = useState({ message: "", error: "" });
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
		setSurgicalRoles((prev: SurgicalRole[]) =>
			prev.filter((role: SurgicalRole) => role.id !== roleId)
		);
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
		<List>
			{surgicalRoles.length > 0 ? (
				surgicalRoles.map((role: SurgicalRole) => (
					<ListItem
						key={role.id}
						divider
						secondaryAction={
							<>
								<IconButton
									edge="end"
									onClick={() => handleEditRole(role)}
									aria-label="edit"
									disabled={!isIdle || deletingId !== null}>
									<Edit color="primary" />
								</IconButton>
								<IconButton
									edge="end"
									onClick={() => handleDeleteRole(role.id)}
									aria-label="delete"
									disabled={!isIdle || deletingId !== null}>
									<Delete color="error" />
								</IconButton>
							</>
						}>
						<ListItemText primary={role.name} />
					</ListItem>
				))
			) : (
				<Box p={2} textAlign="center">
					<Typography>No Surgical Roles were found.</Typography>
				</Box>
			)}
		</List>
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
				<Typography variant="h4" component="h1">
					Surgical Role Management
				</Typography>
				<Button
					variant="contained"
					color="primary"
					startIcon={<Add />}
					onClick={handleAddRole}>
					Add Surgical Role
				</Button>
			</Box>

			<Paper>{renderRolesList()}</Paper>
		</Container>
	);
};

export default SurgicalRolePage;
