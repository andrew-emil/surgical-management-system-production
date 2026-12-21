import { useEffect, useState } from "react";
import {
	Box,
	Button,
	Container,
	IconButton,
	Paper,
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
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** The role shape the old Node API returned. */
interface RoleRequirementRow {
	id: number;
	procedure?: { name?: string; category?: string };
	requiredCount?: number;
}

interface RoleRow {
	id: number;
	name?: string;
	parent?: { name?: string } | null;
	requirements?: RoleRequirementRow[];
}

interface RolesResponse {
	data?: RoleRow[];
}

/** The admin shell passes its own navigate and selection; the router mounts the page bare. */
interface RolesPageProps {
	navigate?: (path: string) => void;
	setSelectedRoleId?: (id: string) => void;
}

const RolesPage = ({ navigate: navigateProp, setSelectedRoleId }: RolesPageProps = {}) => {
	const routerNavigate = useNavigate();
	const navigate = navigateProp ?? ((path: string) => routerNavigate(path));
	const [loading, setLoading] = useState(true);
	const [roles, setRoles] = useState<RoleRow[]>([]);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		const fetchData = async () => {
			try {
				const { data } = await axiosClient.get<RolesResponse>("roles");
				if (active) setRoles(data.data ?? []);
			} catch (caught) {
				if (active)
					setError(getApiMessage(caught, "The roles could not be loaded."));
			} finally {
				if (active) setLoading(false);
			}
		};

		void fetchData();

		return () => {
			active = false;
		};
	}, []);

	const handleDeleteRole = async (roleId: number) => {
		try {
			await axiosClient.delete(`/roles/${roleId}`);
			setRoles((prev) => prev.filter((role) => role.id !== roleId));
		} catch (caught) {
			setError(getApiMessage(caught, "The role could not be deleted."));
		}
	};

	if (loading) {
		return (
			<Container>
				{Array(5)
					.fill(0)
					.map((_, index) => (
						<TableRow key={index}>
							<TableCell>
								<Skeleton variant="text" />
							</TableCell>
							<TableCell>
								<Skeleton variant="text" />
							</TableCell>
							<TableCell>
								<Skeleton variant="text" />
							</TableCell>
							<TableCell>
								<Skeleton variant="text" width="60%" />
								<Skeleton variant="text" width="40%" />
							</TableCell>
							<TableCell>
								<Skeleton variant="circular" width={40} height={40} />
								<Skeleton variant="circular" width={40} height={40} />
							</TableCell>
						</TableRow>
					))}
			</Container>
		);
	}

	if (error) {
		return (
			<Container
				sx={{
					position: "absolute",
					top: "50%",
					left: "50%",
					transform: "translate(-50%, -50%)",
					display: "flex",
					width: "auto",
				}}>
				<Typography variant="h4" sx={{ marginBottom: "1rem", color: "red" }}>
					{error}
				</Typography>
			</Container>
		);
	}

	return (
		<Container maxWidth="lg">
			<Box display="flex" justifyContent="space-between" mb={2} mt={4}>
				<PageHeader title="Roles" />
				<Button
					variant="contained"
					color="primary"
					startIcon={<Add />}
					onClick={() => navigate("/roles/add-role")}>
					Add Role
				</Button>
			</Box>

			<TableContainer component={Paper}>
				<Table>
					<TableHead>
						<TableRow>
							<TableCell>Name</TableCell>
							<TableCell>Parent</TableCell>
							<TableCell>Requirements</TableCell>
							<TableCell>Actions</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{roles.map((role) => (
							<TableRow key={role.id}>
								<TableCell>{role.name}</TableCell>
								<TableCell>{role.parent?.name ?? "N/A"}</TableCell>
								<TableCell>
									{role.requirements?.map((requirement) => (
										<div key={requirement.id}>
											{requirement.procedure?.name} (
											{requirement.procedure?.category}) - Required:{" "}
											{requirement.requiredCount}
										</div>
									))}
								</TableCell>
								<TableCell>
									<IconButton
										onClick={() => {
											navigate(`/roles/edit-role`);
											setSelectedRoleId?.(String(role.id));
										}}>
										<Edit color="primary" />
									</IconButton>
									<IconButton onClick={() => void handleDeleteRole(role.id)}>
										<Delete color="error" />
									</IconButton>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Container>
	);
};

export default RolesPage;
