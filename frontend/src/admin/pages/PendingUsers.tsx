import {
	Alert,
	AlertTitle,
	Box,
	Card,
	CardContent,
	Container,
	Skeleton,
	Typography,
} from "@mui/material";
import { useEffect, useState } from "react";

import { PageHeader } from "../../components/layout";
import axiosClient from "./../../axiosClient";
import { FormButton, FormTextField } from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";

/** GET /api/users/pending */
interface PendingUser {
	id: string;
	firstName?: string;
	lastName?: string;
	email?: string;
	phoneNumber?: string;
	roleName?: string | null;
	departmentName?: string | null;
	affiliationName?: string | null;
	registeredAt?: string;
}

const PendingUsers = () => {
	const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
	const [loading, setLoading] = useState(true);
	const [rejectingUserId, setRejectingUserId] = useState<string | null>(null);
	const [rejectionReason, setRejectionReason] = useState("");
	const [buttonLoading, setButtonLoading] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const loadPendingUsers = async () => {
		try {
			const { data } = await axiosClient.get<PendingUser[]>("/users/pending");
			setPendingUsers(data);
		} catch (caught) {
			setError(getApiMessage(caught, "The pending registrations could not be loaded."));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		void loadPendingUsers();
	}, []);

	const handleApprove = async (userId: string) => {
		setButtonLoading(true);
		setError(null);
		setMessage(null);

		try {
			const { data } = await axiosClient.post<{ message?: string }>(
				`/users/${userId}/approve`
			);
			setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
			setMessage(data.message ?? "Registration approved");
		} catch (caught) {
			setError(getApiMessage(caught, "The registration could not be approved."));
		} finally {
			setButtonLoading(false);
		}
	};

	const handleReject = async (userId: string) => {
		setButtonLoading(true);
		setError(null);
		setMessage(null);

		try {
			const { data } = await axiosClient.post<{ message?: string }>(
				`/users/${userId}/reject`,
				{ reason: rejectionReason || undefined }
			);
			setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
			setMessage(data.message ?? "Registration rejected");
			setRejectingUserId(null);
			setRejectionReason("");
		} catch (caught) {
			setError(getApiMessage(caught, "The registration could not be rejected."));
		} finally {
			setButtonLoading(false);
		}
	};

	if (loading) {
		return (
			<Container sx={{ marginY: "1rem" }}>
				<PageHeader title="Pending users" subtitle="Registrations waiting for a decision." />
				<Skeleton variant="rectangular" height={205} sx={{ marginY: "1rem" }} />
				<Skeleton variant="rectangular" height={205} sx={{ marginY: "1rem" }} />
				<Skeleton variant="rectangular" height={205} sx={{ marginY: "1rem" }} />
			</Container>
		);
	}

	return (
		<Container sx={{ marginY: "1rem" }}>
			<PageHeader title="Pending users" subtitle="Registrations waiting for a decision." />
			{error && (
				<Alert severity="error" sx={{ marginBottom: "1rem", marginTop: "1rem" }}>
					<AlertTitle>Error</AlertTitle>
					{error}
				</Alert>
			)}
			{message && (
				<Alert severity="success" sx={{ marginBottom: "1rem", marginTop: "1rem" }}>
					<AlertTitle>Success</AlertTitle>
					{message}
				</Alert>
			)}
			{pendingUsers.length > 0 ? (
				pendingUsers.map((user) => (
					<Card variant="outlined" sx={{ marginY: "1rem" }} key={user.id}>
						<CardContent>
							<Typography variant="h6" gutterBottom>
								{user.firstName} {user.lastName}
							</Typography>
							<Typography color="text.secondary">Email: {user.email}</Typography>
							<Typography color="text.secondary">
								Phone: {user.phoneNumber}
							</Typography>
							<Typography color="text.secondary">
								Role: {user.roleName ?? "N/A"}
							</Typography>
							<Typography color="text.secondary">
								Affiliation: {user.affiliationName ?? "N/A"}
							</Typography>
							<Typography color="text.secondary">
								Department: {user.departmentName ?? "N/A"}
							</Typography>

							{rejectingUserId === user.id ? (
								<Box sx={{ mt: 2, gap: "1rem" }}>
									<FormTextField
										fullWidth
										multiline
										rows={3}
										label="Rejection Reason"
										value={rejectionReason}
										onChange={(event) =>
											setRejectionReason(event.target.value)
										}
										sx={{ mb: 2 }}
									/>
									<FormButton
										variant="contained"
										color="error"
										onClick={() => void handleReject(user.id)}
										sx={{ margin: 1 }}
										loading={buttonLoading}>
										Confirm Reject
									</FormButton>
									<FormButton
										variant="outlined"
										onClick={() => {
											setRejectingUserId(null);
											setRejectionReason("");
										}}
										sx={{ margin: 1 }}>
										Cancel
									</FormButton>
								</Box>
							) : (
								<Box sx={{ display: "flex", gap: 2, mt: 2 }}>
									<FormButton
										variant="contained"
										color="success"
										onClick={() => void handleApprove(user.id)}
										loading={buttonLoading}>
										Approve
									</FormButton>
									<FormButton
										variant="outlined"
										color="error"
										onClick={() => setRejectingUserId(user.id)}>
										Reject
									</FormButton>
								</Box>
							)}
						</CardContent>
					</Card>
				))
			) : (
				<Typography variant="h5" sx={{ mt: 4, textAlign: "center" }}>
					No pending users.
				</Typography>
			)}
		</Container>
	);
};

export default PendingUsers;
