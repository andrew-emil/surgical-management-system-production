import {
	Alert,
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
import type { Role } from "../../types/api";

const RoleManagementPage = () => {
	const navigate = useNavigate();
	// The loader answers { roles } or { error }. Mapping the envelope itself is what crashed this
	// page with "t.map is not a function" on every load.
	const loaderData = useLoaderData() as
		| { roles?: Role[]; error?: string }
		| undefined;
	const roles: Role[] = loaderData?.roles ?? [];
	const loaderError = loaderData?.error ?? "";

	const handleRowClick = (roleId: number) => {
		navigate(`/role-assign/${roleId ?? ""}`);
	};

	return (
		<Container maxWidth="lg">
			<Box display="flex" justifyContent="space-between" mb={2} mt={4}>
				<Typography variant="h4">Roles Management</Typography>
			</Box>
			{loaderError && (
				<Alert severity="error" sx={{ mb: 2 }}>
					{loaderError}
				</Alert>
			)}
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
									{role.trainingRequirements?.map((req) => (
										<div key={req.id}>
											{req.procedureName}
											{req.minimumSurgicalRoleName
												? ` under ${req.minimumSurgicalRoleName}`
												: ""}{" "}
											- Required: {req.requiredCount}
										</div>
									))}
								</TableCell>
								<TableCell>
									{role.permissions?.map((perm) => (
										<div key={perm.id ?? perm.code}>
											{perm.displayName ?? perm.code}
										</div>
									))}
								</TableCell>
							</TableRow>
						))}
						{roles.length === 0 && !loaderError && (
							<TableRow>
								<TableCell colSpan={4}>
									<Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
										No roles were found.
									</Typography>
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</TableContainer>
		</Container>
	);
};

export default RoleManagementPage;
