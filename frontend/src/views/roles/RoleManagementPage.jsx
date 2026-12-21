import {
	Box,
	Container,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from "@mui/material";
import { useLoaderData, useNavigate } from "react-router";

const RoleManagementPage = () => {
	const navigate = useNavigate();
	const roles = useLoaderData();

	const handleRowClick = (roleId) => {
		navigate(`/role-assign/${roleId}`);
	};

	return (
		<Container maxWidth="lg">
			<Box display="flex" justifyContent="space-between" mb={2} mt={4}>
				<Typography variant="h4">Roles Management</Typography>
			</Box>
			<TableContainer component={Paper}>
				<Table>
					<TableHead>
						<TableRow>
							<TableCell>Name</TableCell>
							<TableCell>Parent</TableCell>
							<TableCell>Requirements</TableCell>
							<TableCell>permissions</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{roles.map((role) => (
							<TableRow
								key={role.id}
								onClick={() => handleRowClick(role.id)}
								sx={{
									"&:hover": {
										backgroundColor: "action.hover",
										cursor: "pointer",
									},
								}}>
								<TableCell>{role.name}</TableCell>
								<TableCell>{role.parent?.name || "N/A"}</TableCell>
								<TableCell>
									{role.requirements?.map((req) => (
										<div key={req.id}>
											{req.procedure.name} ({req.procedure.category}) -
											Required: {req.requiredCount}
										</div>
									))}
								</TableCell>
								<TableCell>
									{role.permissions?.map((perm) => (
										<div key={perm.id}>{perm.action}</div>
									))}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Container>
	);
};

export default RoleManagementPage;
