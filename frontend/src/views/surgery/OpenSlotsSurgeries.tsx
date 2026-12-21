import { Box, CardHeader, Container, Divider } from "@mui/material";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { useLoaderData } from "react-router";
import { useNavigate } from "react-router-dom";
import { FormButton } from "../../components/StyledComponents";
import { PageHeader } from "../../components/layout/PageHeader";
import { spacingScale } from "../../theme/tokens";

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

interface OpenSlotsLoaderData {
	surgeries?: OpenSlotSurgery[];
	pagination?: unknown;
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
	// The loader answers with the paged envelope ({ surgeries, pagination }); reading it as a bare
	// array left .length undefined and the screen said "No available slots" over real rows.
	const loaderData = useLoaderData() as OpenSlotsLoaderData | OpenSlotSurgery[];
	const openSlots: OpenSlotSurgery[] = Array.isArray(loaderData)
		? loaderData
		: (loaderData?.surgeries ?? []);
	const navigate = useNavigate();

	return (
		<Container sx={{ display: "flex", flexDirection: "column", gap: `${spacingScale.md}px` }}>
			<PageHeader
				title="Open slots"
				subtitle="Cases with room for another team member."
			/>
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
