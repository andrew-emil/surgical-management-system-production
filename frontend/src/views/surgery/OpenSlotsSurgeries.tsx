import { Box, CardHeader, Container, Divider } from "@mui/material";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { FormButton } from "../../components/StyledComponents";
import { PageHeader } from "../../components/layout/PageHeader";
import { spacingScale } from "../../theme/tokens";
import { fetchSurgeriesWithOpenSlots } from "../../services/apiSurgery";
import { queryKeys } from "../../api/queryClient";

/** One row of GET /api/surgeries/open-slots, mapped by fetchSurgeriesWithOpenSlots. */
interface OpenSlotSurgery {
	id: string;
	title?: string;
	name?: string;
	affiliationName?: string;
	departmentName?: string;
	leadSurgeonName?: string;
	openSlotsCount?: number;
	totalSlots?: number;
	scheduledStartAt?: string;
	date?: string;
	time?: string;
}

const formatWhen = (surgery: OpenSlotSurgery) => {
	const raw = surgery.scheduledStartAt ?? surgery.date;
	if (!raw) return "";
	const date = new Date(raw);
	if (Number.isNaN(date.getTime())) return "";
	return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
	})}`;
};

export default function OpenSlotsSurgeries() {
	// A React Query now: the route has no loader, and the screen has its own loading and error
	// states instead of inheriting the router's.
	const openSlotsQuery = useQuery({
		queryKey: queryKeys.openSlots,
		queryFn: async () => (await fetchSurgeriesWithOpenSlots()).surgeries,
	});
	const openSlots = (openSlotsQuery.data ?? []) as unknown as OpenSlotSurgery[];
	const navigate = useNavigate();

	return (
		<Container sx={{ display: "flex", flexDirection: "column", gap: `${spacingScale.md}px` }}>
			<PageHeader
				title="Open slots"
				subtitle="Cases with room for another team member."
			/>
			{openSlotsQuery.isPending && (
				<Typography variant="body1" color="text.secondary">
					Loading open slots…
				</Typography>
			)}
			{openSlotsQuery.error && (
				<Typography variant="body1" color="error">
					{openSlotsQuery.error.message}
				</Typography>
			)}
			{openSlots.length > 0 ? (
				openSlots.map((surgery) => {
					return (
						<Card
							key={surgery.id}
							sx={{ width: "100%", p: `${spacingScale.lg}px` }}>
							<CardHeader
								title={surgery.title ?? surgery.name}
								subheader={surgery.affiliationName}
								slotProps={{
									title: { variant: "h6", fontWeight: 600 },
									subheader: { color: "text.secondary" },
								}}
							/>
							<Divider />
							<CardContent>
								<Box sx={{ display: "flex", justifyContent: "space-between" }}>
									<Box display="flex" flexDirection="column" gap={1}>
										<Typography variant="body1">
											<strong>Available Slots:</strong>{" "}
											{surgery.openSlotsCount ?? 0} of {surgery.totalSlots ?? 0}
										</Typography>
										<Typography variant="body1">
											<strong>Department:</strong> {surgery.departmentName}
										</Typography>
										<Typography variant="body1">
											<strong>Lead Surgeon:</strong> {surgery.leadSurgeonName}
										</Typography>
										<Typography variant="body1">
											<strong>Scheduled:</strong> {formatWhen(surgery)}
										</Typography>
									</Box>
									<Box sx={{ alignSelf: "flex-end" }}>
										<FormButton
											type="button"
											variant="contained"
											className="btn btn-black btn-block"
											onClick={() => navigate(`/surgeries-request/${surgery.id}`)}>
											Request Surgery
										</FormButton>
									</Box>
								</Box>
							</CardContent>
						</Card>
					);
				})
			) : (
				<Box sx={{ py: `${spacingScale.xxl}px`, textAlign: "center" }}>
					<Typography sx={{ fontWeight: 600 }}>No open slots right now</Typography>
					<Typography color="text.secondary" sx={{ mt: 1 }}>
						Cases appear here once they are scheduled with a free place on the team.
					</Typography>
				</Box>
			)}
		</Container>
	);
}
