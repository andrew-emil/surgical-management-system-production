import { useRef, useState, type FormEvent } from "react";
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
import { getApiMessage } from "../../types/errors";

/** The shapes the old Node API returned for the role form. */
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

interface ProcedureRequirementInput {
	procedureTypeId: string | number;
	requiredCount: number;
	category: string;
}

const AddRole = () => {
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [buttonLoading, setButtonLoading] = useState(false);
	// The three lists the form needs, as queries. The roles one reads a bare array: the .NET API
	// answers that, and the old code read .data off it, so the parent-role picker was empty.
	const permissionsQuery = useQuery({
		queryKey: queryKeys.rolePermissions(null),
		queryFn: async () => {
			const { data } = await axiosClient.get<PermissionRow[]>("/roles/permissions");
			return data;
		},
	});
	const typesQuery = useQuery({
		queryKey: queryKeys.procedureTypes,
		queryFn: async () => {
			const { data } = await axiosClient.get<ProcedureTypeRow[]>("/procedure-types");
			return data;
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
	const loading =
		permissionsQuery.isPending || typesQuery.isPending || rolesQuery.isPending;
	const loadError =
		permissionsQuery.error ?? typesQuery.error ?? rolesQuery.error ?? null;
	const [parentId, setParentId] = useState<string | number>("");

	const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
	const [procedureRequirements, setProcedureRequirements] = useState<
		ProcedureRequirementInput[]
	>([]);

	const nameRef = useRef<HTMLInputElement | null>(null);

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

	const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setMessage(null);
		setButtonLoading(true);

		try {
			const { data } = await axiosClient.post<{ message?: string }>("/roles/", {
				name: nameRef.current?.value ?? "",
				parentId: Number(parentId),
				permissionActions: selectedPermissions,
				procedureRequirements: procedureRequirements.map((requirement) => ({
					procedureTypeId: Number(requirement.procedureTypeId),
					requiredCount: Number(requirement.requiredCount),
					category: requirement.category,
				})),
			});

			setMessage(data.message ?? "Role created");
		} catch (caught) {
			setError(getApiMessage(caught, "The role could not be created."));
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

	return (
		<FormContainer sx={{ height: "auto", marginY: "1rem" }}>
			<FormCard sx={{ width: 500 }}>
				{(error || loadError) && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Error</AlertTitle>
						{error ??
							getApiMessage(loadError, "The role form could not be loaded.")}
					</Alert>
				)}
				{message && (
					<Alert severity="success" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Success</AlertTitle>
						{message}
					</Alert>
				)}
				<FormTitle>Add New Role</FormTitle>
				<form onSubmit={onSubmit}>
					<FormTextField
						inputRef={nameRef}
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
						loading={buttonLoading}>
						Add role
					</FormButton>
				</form>
			</FormCard>
		</FormContainer>
	);
};

export default AddRole;
