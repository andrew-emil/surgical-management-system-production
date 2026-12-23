import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../api/queryClient";
import {
	Alert,
	AlertTitle,
	Box,
	Button,
	Checkbox,
	FormControl,
	FormControlLabel,
	FormGroup,
	FormHelperText,
	IconButton,
	InputLabel,
	MenuItem,
	Select,
	Skeleton,
} from "@mui/material";
import { Add, Delete } from "@mui/icons-material";

import axiosClient from "../../axiosClient";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
} from "./../../components/StyledComponents";
import { useSearchParams } from "react-router-dom";
import { getApiMessage } from "../../types/errors";

interface PermissionRow {
	id: number;
	action?: string;
	code?: string;
}

interface ProcedureTypeRow {
	id: number;
	name?: string;
	category?: string;
}

interface RoleRow {
	id: number;
	name?: string;
}

/** GET /api/roles/{id} answers RoleResponseDto. */
interface RoleDetailResponse {
	name?: string;
	description?: string | null;
	hierarchyLevel?: number;
	parent?: { id?: number } | null;
	permissions?: PermissionRow[];
	trainingRequirements?: Array<{
		id?: number;
		procedureTypeId?: number;
		procedureName?: string;
		supervisionCategory?: string;
		requiredCount?: number;
	}>;
}

interface ProcedureRequirementInput {
	procedureTypeId: string | number;
	requiredCount: number;
	category: string;
}

/** The admin shell passes the id; the router mounts the page bare. */
interface EditRoleProps {
	roleId?: string | number | null;
}

const EditRole = ({ roleId: roleIdProp }: EditRoleProps = {}) => {
	// The router mounts this page bare, so the id has to come from the query the list navigates to.
	const [searchParams] = useSearchParams();
	const roleId = roleIdProp ?? searchParams.get("id");
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [buttonLoading, setButtonLoading] = useState(false);
	const numericRoleId = roleId ? Number(roleId) : null;
	const roleQuery = useQuery({
		queryKey: queryKeys.role(numericRoleId),
		// GET /api/roles/{id} is the live surface; /roles/get-role/{id} never existed.
		queryFn: async () => {
			const { data } = await axiosClient.get<RoleDetailResponse>(`/roles/${roleId}`);
			return data;
		},
		enabled: Boolean(roleId),
	});
	const permissionsQuery = useQuery({
		queryKey: queryKeys.rolePermissions(numericRoleId),
		queryFn: async () => {
			const { data } = await axiosClient.get<PermissionRow[]>("/roles/permissions");
			return Array.isArray(data) ? data : [];
		},
	});
	const typesQuery = useQuery({
		queryKey: queryKeys.procedureTypes,
		queryFn: async () => {
			const { data } = await axiosClient.get<ProcedureTypeRow[]>("/procedure-types");
			return Array.isArray(data) ? data : [];
		},
	});
	const rolesQuery = useQuery({
		queryKey: queryKeys.roles,
		queryFn: async () => {
			const { data } = await axiosClient.get<RoleRow[] | { data?: RoleRow[] }>("/roles");
			return Array.isArray(data) ? data : (data.data ?? []);
		},
	});

	const permissions = permissionsQuery.data ?? [];
	const procedureTypes = typesQuery.data ?? [];
	const roles = rolesQuery.data ?? [];

	const [name, setName] = useState("");
	const [parentId, setParentId] = useState<string | number>("");
	const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
	const [procedureRequirements, setProcedureRequirements] = useState<
		ProcedureRequirementInput[]
	>([]);

	// The form is seeded once from the role, so a refetch cannot overwrite what the user has typed.
	const seeded = useRef(false);
	useEffect(() => {
		const role = roleQuery.data;
		if (!role || seeded.current) return;
		seeded.current = true;

		setName(role.name ?? "");
		setParentId(role.parent?.id ?? "");
		setSelectedPermissions((role.permissions ?? []).map((permission) => permission.id));
		// RoleResponseDto carries trainingRequirements, not requirements.
		setProcedureRequirements(
			(role.trainingRequirements ?? []).map((requirement) => ({
				procedureTypeId: requirement.procedureTypeId ?? "",
				requiredCount: requirement.requiredCount ?? 1,
				category: requirement.supervisionCategory ?? "",
			}))
		);
	}, [roleQuery.data]);

	const loading =
		Boolean(roleId) &&
		(roleQuery.isPending ||
			permissionsQuery.isPending ||
			typesQuery.isPending ||
			rolesQuery.isPending);
	const loadError =
		roleQuery.error ?? permissionsQuery.error ?? typesQuery.error ?? rolesQuery.error ?? null;

	const addRequirement = () => {
		setProcedureRequirements((prev) => [
			...prev,
			{ procedureTypeId: "", requiredCount: 1, category: "" },
		]);
	};

	const removeRequirement = (index: number) => {
		setProcedureRequirements((prev) => prev.filter((_, i) => i !== index));
	};

	const handleProcedureTypeChange = (
		index: number,
		procedureTypeId: string | number
	) => {
		const selectedProcedure = procedureTypes.find(
			(procedureType) => procedureType.id === procedureTypeId
		);

		setProcedureRequirements((prev) =>
			prev.map((requirement, i) =>
				i === index
					? {
							...requirement,
							procedureTypeId,
							category: selectedProcedure?.category ?? "",
						}
					: requirement
			)
		);
	};

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setButtonLoading(true);
		setError(null);
		setMessage(null);

		try {
			// PUT /api/roles/{id} with UpdateRoleDto: name, parent, permission ids and the
			// procedure requirements under the names the API actually binds.
			const { data } = await axiosClient.put<{ name?: string }>(`/roles/${roleId}`, {
				name,
				updateParentRole: parentId !== "",
				parentRoleId: parentId === "" ? null : Number(parentId),
				permissionIds: selectedPermissions,
				procedureRequirements: procedureRequirements.map((requirement) => ({
					procedureTypeId: Number(requirement.procedureTypeId),
					requiredCount: Number(requirement.requiredCount),
					supervisionCategory: requirement.category,
				})),
			});

			setMessage(`Saved. ${data?.name ?? name} is up to date.`);
		} catch (caught) {
			setError(getApiMessage(caught, "The role could not be updated."));
		} finally {
			setButtonLoading(false);
		}
	};

	if (loading) {
		return (
			<FormContainer>
				<Skeleton variant="rounded" height={300} />
			</FormContainer>
		);
	}

	if (!roleId) {
		return (
			<FormContainer>
				<Alert severity="error">
					<AlertTitle>Error</AlertTitle>
					No role ID specified
				</Alert>
			</FormContainer>
		);
	}

	return (
		<FormContainer sx={{ height: "auto", marginY: "1rem" }}>
			<FormCard sx={{ width: 500 }}>
				{(error || loadError) && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{error ?? getApiMessage(loadError, "The role could not be loaded.")}
					</Alert>
				)}
				{message && (
					<Alert severity="success" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Success</AlertTitle>
						{message}
					</Alert>
				)}
				<FormTitle>Edit Role</FormTitle>

				<form onSubmit={handleSubmit}>
					<FormTextField
						value={name}
						onChange={(event) => setName(event.target.value)}
						type="text"
						label="Role Name"
						variant="outlined"
						fullWidth
						required
						margin="normal"
					/>

					<FormControl fullWidth margin="normal" required>
						<InputLabel>Parent Role</InputLabel>
						<Select
							value={parentId}
							onChange={(event) => setParentId(event.target.value)}
							label="Parent Role">
							{roles.map((role) => (
								<MenuItem key={role.id} value={role.id}>
									{role.name}
								</MenuItem>
							))}
						</Select>
					</FormControl>

					<FormControl component="fieldset" fullWidth margin="normal" required>
						<FormTitle>Permissions</FormTitle>
						<FormGroup
							sx={{
								display: "grid",
								gridTemplateColumns: "repeat(2, 1fr)",
								gap: 1,
							}}>
							{permissions.map((permission) => (
								<FormControlLabel
									key={permission.id}
									control={
										<Checkbox
											checked={selectedPermissions.includes(permission.id)}
											onChange={() =>
												setSelectedPermissions((prev) =>
													prev.includes(permission.id)
														? prev.filter((id) => id !== permission.id)
														: [...prev, permission.id]
												)
											}
										/>
									}
									label={permission.action ?? permission.code}
								/>
							))}
						</FormGroup>
						<FormHelperText>Select at least one permission</FormHelperText>
					</FormControl>

					<Box mt={3} mb={2}>
						<InputLabel required sx={{ mb: 2 }}>
							Procedure Requirements
						</InputLabel>
						{procedureRequirements.map((requirement, index) => (
							<Box
								key={index}
								sx={{
									display: "flex",
									gap: 2,
									mb: 2,
									alignItems: "center",
									flexDirection: "column",
								}}>
								<FormControl fullWidth required>
									<InputLabel>Procedure Type</InputLabel>
									<Select
										value={requirement.procedureTypeId}
										onChange={(event) =>
											handleProcedureTypeChange(index, event.target.value)
										}
										label="Procedure Type">
										{procedureTypes.map((procedureType) => (
											<MenuItem key={procedureType.id} value={procedureType.id}>
												{procedureType.name} ({procedureType.category})
											</MenuItem>
										))}
									</Select>
								</FormControl>

								<FormTextField
									type="number"
									label="Required Count"
									value={requirement.requiredCount}
									onChange={(event) =>
										setProcedureRequirements((prev) =>
											prev.map((entry, i) =>
												i === index
													? {
															...entry,
															requiredCount: Number(event.target.value),
														}
													: entry
											)
										)
									}
									slotProps={{ htmlInput: { min: 1 } }}
									required
									fullWidth
								/>

								<FormTextField
									label="Category"
									value={requirement.category}
									slotProps={{ input: { readOnly: true } }}
									fullWidth
								/>

								<IconButton
									onClick={() => removeRequirement(index)}
									color="error">
									<Delete />
								</IconButton>
							</Box>
						))}

						<Button
							variant="outlined"
							onClick={addRequirement}
							startIcon={<Add />}
							sx={{ mt: 1 }}>
							Add Requirement
						</Button>
					</Box>

					<FormButton
						type="submit"
						variant="contained"
						color="primary"
						disabled={buttonLoading}>
						{buttonLoading ? "Updating..." : "Update Role"}
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default EditRole;
