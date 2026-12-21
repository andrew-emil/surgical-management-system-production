import {
	Checkbox,
	FormControl,
	FormControlLabel,
	FormGroup,
	FormHelperText,
} from "@mui/material";
import { useState } from "react";
import {
	Form,
	useActionData,
	useLoaderData,
	useNavigation,
} from "react-router";
import FeedbackForm from "../../components/FeedbackForm";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTitle,
} from "../../components/StyledComponents";

const RoleAssignmentPage = () => {
	const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);

	const permissions = useLoaderData();
	const actionData = useActionData();
	const navigation = useNavigation();

	const isSubmitting = navigation.state === "submitting";

	// Handle permissions data safely
	if (!permissions || !Array.isArray(permissions)) {
		return (
			<FormContainer>
				<FormCard sx={{ width: "100%" }}>
					<FormTitle>No permissions available</FormTitle>
				</FormCard>
			</FormContainer>
		);
	}

	return (
		<FormContainer>
			<FormCard sx={{ width: "100%" }}>
				<FeedbackForm actionData={actionData} />
				<FormTitle>Role Assignment</FormTitle>
				<Form method="post">
					<input
						type="hidden"
						name="permissions"
						value={selectedPermissions.join(",")}
					/>
					<FormControl component="fieldset" fullWidth margin="normal" required>
						<FormTitle>Permissions</FormTitle>
						<FormGroup
							sx={{
								display: "grid",
								gridTemplateColumns: "repeat(2, 1fr)",
								gap: 1,
							}}>
							{permissions.map((permission: { id: number }) => (
								<FormControlLabel
									key={permission.id}
									control={
										<Checkbox
											checked={selectedPermissions.includes(permission.id)}
											onChange={() =>
												setSelectedPermissions((prev) =>
													prev.includes(permission.id)
														? prev.filter((id: number) => id !== permission.id)
														: [...prev, permission.id]
												)
											}
										/>
									}
									label={String((permission as { action?: string }).action ?? "")}
								/>
							))}
						</FormGroup>
						<FormHelperText>Select at least one permission</FormHelperText>
					</FormControl>
					<FormButton
						type="submit"
						variant="contained"
						color="primary"
						disabled={selectedPermissions.length === 0 || isSubmitting}
						loading={isSubmitting}>
						Assign Role
					</FormButton>
				</Form>
			</FormCard>
		</FormContainer>
	);
};

export default RoleAssignmentPage;
