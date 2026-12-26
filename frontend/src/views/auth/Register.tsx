import {
	Alert,
	AlertTitle,
	Box,
	FormControl,
	InputLabel,
	MenuItem,
	Select,
	Typography,
} from "@mui/material";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";

import { register } from "../../api/auth";
import {
	fetchAffiliations,
	fetchDepartments,
	fetchRegistrationRoles,
} from "../../api/registration";
import { queryKeys } from "../../api/queryClient";
import DarkModeButton from "../../components/darkmodeButton";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
	PasswordTextField,
} from "../../components/StyledComponents";
import { getApiMessage, isApiError } from "../../types/errors";

export default function Register() {
	const navigate = useNavigate();

	const [firstName, setFirstName] = useState("");
	const [lastName, setLastName] = useState("");
	const [email, setEmail] = useState("");
	const [phoneNumber, setPhoneNumber] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [affiliationId, setAffiliationId] = useState<number | "">("");
	const [departmentId, setDepartmentId] = useState<number | "">("");
	const [roleId, setRoleId] = useState<number | "">("");
	const [confirmError, setConfirmError] = useState<string | null>(null);

	const roles = useQuery({
		queryKey: queryKeys.roles,
		queryFn: fetchRegistrationRoles,
	});

	const affiliations = useQuery({
		queryKey: queryKeys.affiliations,
		queryFn: fetchAffiliations,
	});

	const departments = useQuery({
		queryKey: queryKeys.departments(
			affiliationId === "" ? null : Number(affiliationId)
		),
		queryFn: () => fetchDepartments(Number(affiliationId)),
		enabled: affiliationId !== "",
	});

	const createAccount = useMutation({
		mutationFn: register,
		onSuccess: () =>
			navigate("/otp", { state: { email: email.trim().toLowerCase() } }),
	});

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (password !== confirmPassword) {
			setConfirmError("Passwords do not match");
			return;
		}
		setConfirmError(null);

		// The selects are required by the API; catching it here keeps the message next to them.
		if (affiliationId === "" || departmentId === "" || roleId === "") {
			return;
		}

		createAccount.mutate({
			firstName: firstName.trim(),
			lastName: lastName.trim(),
			email: email.trim().toLowerCase(),
			phoneNumber: phoneNumber.trim(),
			password,
			roleId: Number(roleId),
			departmentId: Number(departmentId),
			affiliationId: Number(affiliationId),
		});
	};

	const error = createAccount.error;
	const fieldError = (field: string) =>
		isApiError(error) ? error.fieldError(field) : undefined;
	const selectionMissing =
		affiliationId === "" || departmentId === "" || roleId === "";

	return (
		<FormContainer
			sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
			<FormCard variant="register" className="form" sx={{ maxHeight: "200vh" }}>
				{error && (
					<Alert severity="error" sx={{ marginBottom: "1rem" }}>
						<AlertTitle>Registration failed</AlertTitle>
						{getApiMessage(error, "Something went wrong. Try again.")}
					</Alert>
				)}

				<form method="post" onSubmit={handleSubmit}>
					<Box
						sx={{
							display: "flex",
							flexDirection: { xs: "column", sm: "row" },
							gap: "1rem",
						}}>
						<Box sx={{ width: { xs: "100%", sm: "50%" } }}>
							<FormTitle variant="h1" className="title">
								Personal Information
							</FormTitle>
							<FormTextField
								name="firstName"
								id="firstName"
								label="First Name"
								variant="standard"
								autoComplete="given-name"
								value={firstName}
								onChange={(event) => setFirstName(event.target.value)}
								error={!!fieldError("firstName")}
								helperText={fieldError("firstName")}
								required
							/>
							<FormTextField
								name="lastName"
								id="lastName"
								label="Last Name"
								variant="standard"
								autoComplete="family-name"
								value={lastName}
								onChange={(event) => setLastName(event.target.value)}
								error={!!fieldError("lastName")}
								helperText={fieldError("lastName")}
								required
							/>
							<FormTextField
								type="email"
								name="email"
								id="email"
								label="Email"
								variant="standard"
								autoComplete="email"
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								error={!!fieldError("email")}
								helperText={fieldError("email")}
								required
							/>
							<FormTextField
								name="phoneNumber"
								id="phoneNumber"
								label="Phone (with country code)"
								variant="standard"
								autoComplete="tel"
								placeholder="+201234567890"
								value={phoneNumber}
								onChange={(event) => setPhoneNumber(event.target.value)}
								error={!!fieldError("phoneNumber")}
								helperText={
									fieldError("phoneNumber") ??
									"8 to 15 digits, optionally starting with +"
								}
								required
							/>
							<PasswordTextField
								name="password"
								id="password"
								label="Password"
								variant="standard"
								autoComplete="new-password"
								value={password}
								onChange={(event) => setPassword(event.target.value)}
								error={!!fieldError("password")}
								helperText={
									fieldError("password") ??
									"At least 8 characters, with upper and lower case, a digit and a symbol"
								}
								required
							/>
							<PasswordTextField
								name="confirmPassword"
								id="confirmPassword"
								label="Confirm Password"
								variant="standard"
								autoComplete="new-password"
								value={confirmPassword}
								onChange={(event) =>
									setConfirmPassword(event.target.value)
								}
								error={!!confirmError}
								helperText={confirmError ?? " "}
								required
							/>
						</Box>
						<Box sx={{ width: { xs: "100%", sm: "50%" } }}>
							<FormTitle variant="h1" className="title">
								Professional Details
							</FormTitle>
							<FormControl variant="standard" sx={{ minWidth: "100%" }}>
								<InputLabel id="affiliation-label">Affiliation</InputLabel>
								<Select
									labelId="affiliation-label"
									id="affiliation"
									value={affiliationId}
									label="Affiliation"
									onChange={(event) => {
										setAffiliationId(Number(event.target.value));
										setDepartmentId("");
									}}>
									<MenuItem value="">
										<em>None</em>
									</MenuItem>
									{(affiliations.data ?? []).map((affiliation) => (
										<MenuItem key={affiliation.id} value={affiliation.id}>
											{affiliation.name}
										</MenuItem>
									))}
								</Select>
							</FormControl>
							<FormControl
								variant="standard"
								sx={{ minWidth: "100%", marginTop: "1rem" }}>
								<InputLabel id="department-label">Department</InputLabel>
								<Select
									labelId="department-label"
									id="department"
									value={departmentId}
									label="Department"
									onChange={(event) =>
										setDepartmentId(Number(event.target.value))
									}
									disabled={
										affiliationId === "" ||
										(departments.data ?? []).length === 0
									}>
									<MenuItem value="">
										<em>None</em>
									</MenuItem>
									{(departments.data ?? []).map((department) => (
										<MenuItem key={department.id} value={department.id}>
											{department.name}
										</MenuItem>
									))}
								</Select>
							</FormControl>
							<FormControl
								variant="standard"
								sx={{ minWidth: "100%", marginTop: "1rem" }}>
								<InputLabel id="role-label">Role</InputLabel>
								<Select
									labelId="role-label"
									id="role"
									value={roleId}
									label="Role"
									onChange={(event) => setRoleId(Number(event.target.value))}>
									<MenuItem value="">
										<em>None</em>
									</MenuItem>
									{(roles.data ?? []).map((role) => (
										<MenuItem key={role.id} value={role.id}>
											{role.name}
										</MenuItem>
									))}
								</Select>
							</FormControl>
							{selectionMissing && (
								<Typography
									variant="body2"
									sx={{ marginTop: "1rem", color: "text.secondary" }}>
									Pick an affiliation, a department and a role to continue.
								</Typography>
							)}
						</Box>
					</Box>
					<FormButton
						variant="contained"
						className="btn btn-black"
						type="submit"
						loading={createAccount.isPending}
						disabled={selectionMissing}>
						Sign-Up
					</FormButton>
				</form>
				<Typography
					variant="body2"
					className="message"
					sx={{ marginTop: "1rem", textAlign: "center" }}>
					Already Have An Account? <Link to="/login">Login</Link>
				</Typography>
			</FormCard>
			<DarkModeButton />
		</FormContainer>
	);
}
