import {
	Alert,
	Box,
	Button,
	Card,
	CardContent,
	CardHeader,
	Container,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	TextField,
	Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
	fetchSurgeryRequests,
	handleApproveOrRejectRequest,
} from "../../services/apiRequestSurgery";
import { queryKeys } from "../../api/queryClient";
import { PageHeader } from "../../components/layout/PageHeader";
import { spacingScale } from "../../theme/tokens";

/** One row of GET /api/surgeries/{id}/participation-requests. */
interface RequestItem {
	id: string;
	surgeryId: string;
	traineeId: string;
	traineeName: string;
	requestedSurgicalRoleId: number;
	requestedSurgicalRoleName: string;
	status: string;
	applicantNotes: string | null;
	rejectionReason: string | null;
	createdAt: string;
	reviewedAt: string | null;
}

const formatDate = (value: string | null) => {
	if (!value) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
};

export default function RequestsForSurgery() {
	const { surgeryId } = useParams();
	// The list is a React Query; deciding a request invalidates it, so the page shows the server's
	// answer rather than a locally patched copy.
	const queryClient = useQueryClient();
	const requestsQuery = useQuery({
		queryKey: queryKeys.surgeryRequests(surgeryId),
		queryFn: async () => (await fetchSurgeryRequests(surgeryId ?? "")) as RequestItem[],
		enabled: Boolean(surgeryId),
	});

	const [requests, setRequests] = useState<RequestItem[]>([]);

	useEffect(() => {
		if (requestsQuery.data) setRequests(requestsQuery.data);
	}, [requestsQuery.data]);
	const [msg, setMsg] = useState<string | null>(null);
	const [err, setErr] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [rejecting, setRejecting] = useState<RequestItem | null>(null);
	const [rejectionReason, setRejectionReason] = useState("");

	async function decide(isApproved: boolean, item: RequestItem, reason?: string) {
		if (!surgeryId) {
			setErr("A surgery id is needed to decide a request.");
			return;
		}

		setLoading(true);
		setErr(null);
		const response = await handleApproveOrRejectRequest(
			isApproved,
			item.id,
			surgeryId,
			reason
		);
		if ("error" in response) {
			setErr(response.error);
		} else {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.surgeryRequests(surgeryId),
			});
			setRequests((prev) =>
				prev.map((request) =>
					request.id === item.id
						? {
								...request,
								status: isApproved ? "Approved" : "Rejected",
								rejectionReason: isApproved ? null : (reason ?? null),
								reviewedAt: new Date().toISOString(),
							}
						: request
				)
			);
			setMsg(response.message);
		}

		setLoading(false);
	}

	const confirmReject = async () => {
		const item = rejecting;
		if (!item) return;
		if (rejectionReason.trim().length === 0) {
			setErr("A rejection needs a reason.");
			return;
		}
		setRejecting(null);
		await decide(false, item, rejectionReason.trim());
		setRejectionReason("");
	};

	return (
		<Container sx={{ py: 4, display: "flex", flexDirection: "column", gap: `${spacingScale.lg}px` }}>
			<PageHeader
				title="Participation requests"
				subtitle="Trainees asking for a place on this case."
			/>
			{msg && <Alert severity="success">{msg}</Alert>}
			{err && <Alert severity="error">{err}</Alert>}
			{requests.length === 0 && !msg && !err && (
				<Typography color="text.secondary">No requests for this surgery.</Typography>
			)}
			{requests.map((request: RequestItem, index: number) => (
				<Card key={request.id} sx={{ width: "100%" }}>
					<CardHeader
						title={`Request #${index + 1}`}
						subheader={`Status: ${request.status}`}
						slotProps={{
							title: { variant: "h6", fontWeight: 600 },
							subheader: { color: "text.secondary" },
						}}
					/>
					<Divider />
					<CardContent sx={{ p: `${spacingScale.lg}px` }}>
						<Typography variant="subtitle1" gutterBottom>
							Created At: {formatDate(request.createdAt)}
						</Typography>

						{request.reviewedAt && (
							<Typography variant="subtitle1" color="success.main">
								Reviewed At: {formatDate(request.reviewedAt)}
							</Typography>
						)}

						{request.rejectionReason && (
							<Typography variant="subtitle1" color="error">
								Rejection Reason: {request.rejectionReason}
							</Typography>
						)}

						<Divider sx={{ my: 2 }} />

						<Box display="flex" gap={4} flexWrap="wrap" justifyContent="space-between">
							<Box display={"flex"} gap={3}>
								<Box>
									<Typography variant="h6" gutterBottom>
										Trainee Info
									</Typography>
									<Typography>Name: {request.traineeName}</Typography>
									<Typography>
										Requested Role: {request.requestedSurgicalRoleName}
									</Typography>
									{request.applicantNotes && (
										<Typography>Notes: {request.applicantNotes}</Typography>
									)}
								</Box>
							</Box>

							{request.status === "Pending" && (
								<Box
									alignSelf={"flex-end"}
									display="flex"
									flexDirection="column"
									gap={2}>
									<Button
										type="button"
										variant="contained"
										onClick={() => decide(true, request)}
										disabled={loading}>
										Approve
									</Button>
									<Button
										type="button"
										variant="outlined"
										color="error"
										onClick={() => {
											setErr(null);
											setRejecting(request);
										}}
										disabled={loading}>
										Reject
									</Button>
								</Box>
							)}
						</Box>
					</CardContent>
				</Card>
			))}

			<Dialog open={rejecting !== null} onClose={() => setRejecting(null)} fullWidth>
				<DialogTitle>Reject request</DialogTitle>
				<DialogContent>
					<TextField
						autoFocus
						margin="dense"
						label="Rejection reason"
						fullWidth
						multiline
						minRows={3}
						value={rejectionReason}
						onChange={(event) => setRejectionReason(event.target.value)}
					/>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setRejecting(null)}>Cancel</Button>
					<Button variant="contained" color="error" onClick={confirmReject}>
						Reject
					</Button>
				</DialogActions>
			</Dialog>
		</Container>
	);
}
