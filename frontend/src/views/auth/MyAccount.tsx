import {
	Alert,
	AlertTitle,
	Avatar,
	Box,
	FormControl,
	InputLabel,
	NativeSelect,
	Skeleton,
	Typography,
} from "@mui/material";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
	deleteAccount,
	fetchProfile,
	fetchTrainingProgress,
	updateAccount,
	type AccountUpdate,
} from "../../api/account";
import { queryKeys } from "../../api/queryClient";
import { setAccessToken } from "../../api/tokenStore";
import RequirementProgress from "../../components/auth/RequirementProgress";
import Requirements from "../../components/auth/Requirements";
import {
	FormButton,
	FormCard,
	FormContainer,
	FormTextField,
	FormTitle,
	PasswordTextField,
} from "../../components/StyledComponents";
import { useStateContext } from "../../context/contextprovider";
import { getApiMessage, isApiError } from "../../types/errors";

const PROGRESS_NOT_CONFIGURED =
	"No training requirements are configured for your role yet.";

export default function MyAccount() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { logout, reloadUser } = useStateContext();

	const profileQuery = useQuery({
		queryKey: queryKeys.profile,
		queryFn: fetchProfile,
	});
	const progressQuery = useQuery({
		queryKey: queryKeys.trainingProgress,
		queryFn: fetchTrainingProgress,
	});

	const [firstName, setFirstName] = useState("");
	const [lastName, setLastName] = useState("");
	const [email, setEmail] = useState("");
	const [phoneNumber, setPhoneNumber] = useState("");
	const [oldPassword, setOldPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [avatar, setAvatar] = useState<File | null>(null);
	const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
	const [confirmError, setConfirmError] = useState<string | null>(null);

	const profile = profileQuery.data;

	// The form starts from the server's copy and is only editable after it arrives.
	useEffect(() => {
		if (!profile) return;
		setFirstName(profile.firstName ?? "");
		setLastName(profile.lastName ?? "");
		setEmail(profile.email ?? "");
		setPhoneNumber(profile.phoneNumber ?? "");
	}, [profile]);

	useEffect(() => {
		if (!avatar) {
			setAvatarPreview(null);
			return;
		}

		const url = URL.createObjectURL(avatar);
		setAvatarPreview(url);
		return () => URL.revokeObjectURL(url);
	}, [avatar]);

	const save = useMutation({
		mutationFn: (update: AccountUpdate) => updateAccount(update),
		onSuccess: async (response) => {
			// A password change bumps the token version, so the API hands back a fresh access token.
			setAccessToken(response.accessToken);
			setOldPassword("");
			setNewPassword("");
			setConfirmPassword("");
			setAvatar(null);
			await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
			await reloadUser();
		},
	});

	const remove = useMutation({
		mutationFn: deleteAccount,
		onSuccess: async () => {
			// The account is gone, so the cookie is worthless; clearing it keeps the browser tidy.
			await logout();
			navigate("/login", { replace: true });
		},
	});

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (newPassword && newPassword !== confirmPassword) {
			setConfirmError("Passwords do not match");
			return;
		}
		if (newPassword && !oldPassword) {
			setConfirmError("Enter your current password to set a new one");
			return;
		}
		setConfirmError(null);

		save.mutate({
			firstName: firstName.trim(),
			lastName: lastName.trim(),
			email: email.trim(),
			phoneNumber: phoneNumber.trim(),
			oldPassword: newPassword ? oldPassword : undefined,
			newPassword: newPassword || undefined,
			avatar,
		});
	};

	const handleDelete = () => {
		if (
			window.confirm(
				"Are you sure you want to delete your account? This action cannot be undone."
			)
		) {
			remove.mutate();
		}
	};

	if (profileQuery.isLoading) {
		return (
			<FormContainer>
				<Skeleton variant="rounded" height={320} />
			</FormContainer>
		);
	}

	if (profileQuery.error || !profile) {
		return (
			<FormContainer>
				<Alert severity="error">
					<AlertTitle>Could not load your account</AlertTitle>
					{getApiMessage(profileQuery.error, "The profile request failed.")}
				</Alert>
			</FormContainer>
		);
	}

	const progress = progressQuery.data ?? [];
	const totalRequired = progress.reduce((sum, item) => sum + item.requiredCount, 0);
	const totalCompleted = progress.reduce(
		(sum, item) => sum + Math.min(item.completedCount, item.requiredCount),
		0
	);
	const completionPercentage =
		totalRequired > 0 ? Math.round((totalCompleted / totalRequired) * 100) : 0;
	const requirements = progress.map((item) => ({
		procedureId: item.procedureTypeId,
		procedureName: item.procedureName,
		category: item.supervisionCategory,
		completed: item.completedCount,
		required: item.requiredCount,
	}));

	const fieldError = (field: string) =>
		isApiError(save.error) ? save.error.fieldError(field) : undefined;

	return (
		<FormContainer sx={{ display: "flex", flexDirection: "column" }}>
			<FormTitle variant="h1" className="title">
				My Account
			</FormTitle>

			<Box
				sx={{
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					gap: 1,
				}}>
				<Avatar
					sx={{ width: 100, height: 100 }}
					src={avatarPreview ?? profile.avatarUrl ?? undefined}
					alt={`${profile.firstName} ${profile.lastName}`}
				/>
				<label htmlFor="picture-upload">
					<Typography variant="body2" component="span" sx={{ mr: 1 }}>
						Profile picture
					</Typography>
					<input
						id="picture-upload"
						type="file"
						accept="image/*"
						onChange={(event) => setAvatar(event.target.files?.[0] ?? null)}
					/>
				</label>
			</Box>

			<form method="post" onSubmit={handleSubmit}>
				<FormCard sx={{ width: "100%", maxWidth: "900px" }}>
					{save.error && (
						<Alert severity="error" sx={{ marginBottom: "1rem" }}>
							<AlertTitle>Could not save</AlertTitle>
							{getApiMessage(save.error, "The update was rejected.")}
						</Alert>
					)}
					{save.isSuccess && (
						<Alert severity="success" sx={{ marginBottom: "1rem" }}>
							<AlertTitle>Saved</AlertTitle>
							Your account was updated.
						</Alert>
					)}

					<Box
						sx={{
							display: "flex",
							flexDirection: "column",
							marginBottom: "1rem",
							gap: "1rem",
							alignItems: "flex-start",
							width: "90%",
						}}>
						<FormTitle variant="h1" className="title">
							Personal Information
						</FormTitle>
						<FormTextField
							label="First Name"
							name="firstName"
							id="firstName"
							value={firstName}
							onChange={(event) => setFirstName(event.target.value)}
							error={!!fieldError("firstName")}
							helperText={fieldError("firstName")}
						/>
						<FormTextField
							label="Last Name"
							name="lastName"
							id="lastName"
							value={lastName}
							onChange={(event) => setLastName(event.target.value)}
							error={!!fieldError("lastName")}
							helperText={fieldError("lastName")}
						/>
						<FormTextField
							type="email"
							label="Email"
							name="email"
							id="email"
							value={email}
							onChange={(event) => setEmail(event.target.value)}
							error={!!fieldError("email")}
							helperText={fieldError("email")}
						/>
						<FormTextField
							label="Phone Number"
							name="phoneNumber"
							id="phoneNumber"
							value={phoneNumber}
							onChange={(event) => setPhoneNumber(event.target.value)}
							error={!!fieldError("phoneNumber")}
							helperText={fieldError("phoneNumber")}
						/>
					</Box>

					<Box
						sx={{
							display: "flex",
							flexDirection: "column",
							marginY: "2rem",
							gap: "1rem",
							alignItems: "flex-start",
							width: "90%",
						}}>
						<FormTitle variant="h1" className="title">
							Professional Details
						</FormTitle>
						<FormControl
							variant="standard"
							sx={{ width: { xs: "100%", sm: "50%" } }}>
							<InputLabel id="affiliation-label" shrink>
								Affiliation
							</InputLabel>
							<NativeSelect
								id="affiliation"
								value={profile.affiliation?.id ?? ""}
								disabled
								inputProps={{ "aria-label": "Affiliation" }}>
								<option value={profile.affiliation?.id ?? ""}>
									{profile.affiliation?.name ?? "Not set"}
								</option>
							</NativeSelect>
						</FormControl>
						<FormControl
							variant="standard"
							sx={{ width: { xs: "100%", sm: "50%" }, marginTop: "1rem" }}>
							<InputLabel id="department-label" shrink>
								Department
							</InputLabel>
							<NativeSelect
								id="department"
								value={profile.department?.id ?? ""}
								disabled
								inputProps={{ "aria-label": "Department" }}>
								<option value={profile.department?.id ?? ""}>
									{profile.department?.name ?? "Not set"}
								</option>
							</NativeSelect>
						</FormControl>
						<FormControl
							variant="standard"
							sx={{ width: { xs: "100%", sm: "50%" }, marginTop: "1rem" }}>
							<InputLabel id="role-label" shrink>
								Role
							</InputLabel>
							<NativeSelect
								id="role"
								value={profile.roleName ?? ""}
								disabled
								inputProps={{ "aria-label": "Role" }}>
								<option value={profile.roleName ?? ""}>
									{profile.roleName ?? "Not set"}
								</option>
							</NativeSelect>
						</FormControl>
					</Box>

					<hr />

					<Box
						sx={{
							display: "flex",
							flexDirection: "column",
							marginY: "2rem",
							gap: "1rem",
							alignItems: "flex-start",
							width: "90%",
						}}>
						<FormTitle variant="h1" className="title">
							Doctor Progress
						</FormTitle>
						{progressQuery.isLoading && (
							<Skeleton variant="rounded" height={60} />
						)}
						{progressQuery.error && (
							<Typography color="error">
								{getApiMessage(
									progressQuery.error,
									"Training progress could not be loaded."
								)}
							</Typography>
						)}
						{!progressQuery.isLoading &&
							!progressQuery.error &&
							progress.length === 0 && (
								<Typography>{PROGRESS_NOT_CONFIGURED}</Typography>
							)}
						{progress.length > 0 && (
							<>
								<Typography>
									{totalRequired > 0
										? `${totalCompleted} of ${totalRequired} required procedures logged`
										: PROGRESS_NOT_CONFIGURED}
								</Typography>
								<RequirementProgress percentage={completionPercentage} />
								<Requirements requirements={requirements} />
							</>
						)}
					</Box>

					<hr />

					<Box
						sx={{
							display: "flex",
							flexDirection: "column",
							marginY: "2rem",
							gap: "1rem",
							alignItems: "flex-start",
							width: "90%",
						}}>
						<FormTitle variant="h1" className="title">
							Change password
						</FormTitle>
						<PasswordTextField
							label="current password"
							name="oldPassword"
							id="oldPassword"
							autoComplete="current-password"
							value={oldPassword}
							onChange={(event) => setOldPassword(event.target.value)}
							error={!!fieldError("oldPassword")}
							helperText={fieldError("oldPassword")}
						/>
						<PasswordTextField
							label="new password"
							name="newPassword"
							id="newPassword"
							autoComplete="new-password"
							value={newPassword}
							onChange={(event) => setNewPassword(event.target.value)}
							error={!!fieldError("newPassword")}
							helperText={
								fieldError("newPassword") ??
								"Leave both password fields empty to keep your current password"
							}
						/>
						<PasswordTextField
							label="confirm new password"
							name="confirmPassword"
							id="confirmPassword"
							autoComplete="new-password"
							value={confirmPassword}
							onChange={(event) => setConfirmPassword(event.target.value)}
							error={!!confirmError}
							helperText={confirmError ?? " "}
						/>
					</Box>

					<FormButton
						sx={{
							width: "200px",
							maxWidth: "80%",
							mx: "auto",
							display: "flex",
							justifyContent: "center",
						}}
						variant="contained"
						className="btn btn-black"
						type="submit"
						loading={save.isPending}>
						Update account
					</FormButton>
				</FormCard>
			</form>

			{remove.error && (
				<Alert severity="error" sx={{ marginTop: "1rem" }}>
					<AlertTitle>Could not delete the account</AlertTitle>
					{getApiMessage(remove.error, "The request was rejected.")}
				</Alert>
			)}
			<FormButton
				sx={{
					width: "200px",
					maxWidth: "80%",
					mx: "auto",
					mt: 2,
					display: "flex",
					justifyContent: "center",
					color: "error.main",
				}}
				className="btn btn-red"
				loading={remove.isPending}
				onClick={handleDelete}>
				Delete Account
			</FormButton>
		</FormContainer>
	);
}
