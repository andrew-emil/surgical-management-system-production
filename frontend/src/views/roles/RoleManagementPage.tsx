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
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchRoles } from "../../services/apiRoles";
import { queryKeys } from "../../api/queryClient";
import type { Role } from "../../types/api";
import {
	clinicalPalette,
	radii,
	spacingScale,
	typeScale,
	type ThemeMode,
} from "../../theme/tokens";
import { StaggerItem, StaggerList } from "../../components/ui/MotionPrimitives";

/**
 * One role as a card, for the widths where the four-column table can only be read by dragging it
 * sideways. Same fields as the row: name, parent, requirements, permissions. The whole card opens
 * the role's permission assignment, which is what clicking the row does.
 */
function RoleCard({ role, onOpen }: { role: Role; onOpen: () => void }) {
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];

	return (
		<Box
			role="link"
			aria-label={`Open ${role.name}`}
			tabIndex={0}
			onClick={onOpen}
			onKeyDown={(event) => {
				if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					onOpen();
				}
			}}
			sx={{
				border: "1px solid",
				borderColor: tokens.borderDefault,
				borderRadius: `${radii.lg}px`,
				backgroundColor: tokens.surface,
				p: `${spacingScale.md}px`,
				cursor: "pointer",
				"&:hover": { borderColor: tokens.primary },
			}}>
			<Typography sx={{ ...typeScale.subtitle, color: tokens.textPrimary }}>
				{role.name}
			</Typography>
			<Typography sx={{ ...typeScale.body, color: tokens.textSecondary }}>
				{role.parent?.name ? `Reports to ${role.parent.name}` : "Top of the hierarchy"}
			</Typography>

			<Box sx={{ mt: `${spacingScale.md}px` }}>
				<Typography
					sx={{
						...typeScale.label,
						textTransform: "uppercase",
						color: tokens.textSecondary,
					}}>
					Requirements
				</Typography>
				{role.trainingRequirements?.length ? (
					role.trainingRequirements.map((req) => (
						<Typography
							key={req.id}
							sx={{ ...typeScale.body, color: tokens.textPrimary }}>
							{req.procedureName}
							{req.minimumSurgicalRoleName ? ` under ${req.minimumSurgicalRoleName}` : ""} -{" "}
							{req.requiredCount}
						</Typography>
					))
				) : (
					<Typography sx={{ ...typeScale.body, color: tokens.textMuted }}>
						None
					</Typography>
				)}
			</Box>

			<Box
				sx={{
					mt: `${spacingScale.sm}px`,
					pt: `${spacingScale.sm}px`,
					borderTop: "1px solid",
					borderColor: tokens.borderSubtle,
				}}>
				<Typography
					sx={{
						...typeScale.label,
						textTransform: "uppercase",
						color: tokens.textSecondary,
					}}>
					Permissions
				</Typography>
				{role.permissions?.length ? (
					role.permissions.map((perm) => (
						<Typography
							key={perm.id ?? perm.code}
							sx={{ ...typeScale.body, color: tokens.textPrimary }}>
							{perm.displayName ?? perm.code}
						</Typography>
					))
				) : (
					<Typography sx={{ ...typeScale.body, color: tokens.textMuted }}>
						None
					</Typography>
				)}
			</Box>
		</Box>
	);
}

const RoleManagementPage = () => {
	const navigate = useNavigate();
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];
	// Below sm the table is replaced by cards; the four columns need more room than a phone has.
	const isCompact = useMediaQuery(theme.breakpoints.down("sm"));
	// A React Query now, so the page owns its loading and error states instead of the router.
	const rolesQuery = useQuery({
		queryKey: queryKeys.roles,
		queryFn: async () => {
			const result = await fetchRoles();
			if ("error" in result) throw new Error(result.error);
			return result.roles;
		},
	});
	const roles: Role[] = rolesQuery.data ?? [];
	const loaderError = rolesQuery.error?.message ?? "";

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
			{isCompact ? (
				<StaggerList
					style={{
						display: "flex",
						flexDirection: "column",
						gap: `${spacingScale.md}px`,
					}}>
					{roles.map((role, index) => (
						<StaggerItem key={role.id} index={index}>
							<RoleCard role={role} onOpen={() => handleRowClick(role.id)} />
						</StaggerItem>
					))}
					{roles.length === 0 && !loaderError && (
						<Typography sx={{ ...typeScale.body, color: tokens.textSecondary, py: 3 }}>
							No roles were found.
						</Typography>
					)}
				</StaggerList>
			) : (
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
			)}
		</Container>
	);
};

export default RoleManagementPage;
