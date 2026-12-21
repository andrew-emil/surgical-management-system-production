import {
	Alert,
	AlertTitle,
	Button,
	Card,
	CardActions,
	CardContent,
	Container,
	Skeleton,
	Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { fetchUserSurgeries } from "../services/apiSurgery";
import StarRating from "../components/StarRating";
import { useStateContext } from "../context/contextprovider";
import { getApiMessage } from "../types/errors";

/** The shape the old Node API returned. The .NET surgery endpoints do not exist yet. */
interface HomeSurgery {
	id: string;
	status?: string;
	name?: string;
	stars?: number;
	date?: string;
	time?: string;
	cptCode?: string;
	icdCode?: string;
}

const statusColors: Record<string, string> = {
	Completed: "green",
	Ongoing: "yellow",
	Cancelled: "red",
};

export default function Home() {
	const navigate = useNavigate();
	const { isAuthenticated } = useStateContext();

	const surgeries = useQuery({
		queryKey: ["surgeries", "mine"],
		queryFn: async () => (await fetchUserSurgeries()) as unknown as HomeSurgery[],
		// Nothing to ask for while signed out, and the endpoint is not in the .NET API yet.
		enabled: isAuthenticated,
	});

	if (surgeries.isLoading) {
		return (
			<Container>
				<Skeleton variant="rounded" height={120} sx={{ marginY: "1rem" }} />
				<Skeleton variant="rounded" height={120} sx={{ marginY: "1rem" }} />
			</Container>
		);
	}

	if (surgeries.error) {
		return (
			<Container>
				<Alert
					severity="warning"
					sx={{ marginY: "1rem" }}
					action={
						<Button
							color="inherit"
							size="small"
							onClick={() => void surgeries.refetch()}>
							Retry
						</Button>
					}>
					<AlertTitle>Your surgeries could not be loaded</AlertTitle>
					{getApiMessage(surgeries.error, "The request failed.")}
				</Alert>
			</Container>
		);
	}

	const list = surgeries.data ?? [];

	return (
		<Container>
			{list.length > 0 ? (
				list.map((surgery) => (
					<Card variant="outlined" key={surgery.id} sx={{ marginY: "1rem" }}>
						<CardContent>
							<Typography
								gutterBottom
								sx={{
									color: statusColors[surgery.status ?? ""] ?? "inherit",
									fontSize: 14,
								}}>
								{surgery.status}
							</Typography>
							<Typography variant="h5" component="div">
								{surgery.name}
							</Typography>

							<StarRating rating={surgery.stars} />

							<Typography variant="body2">
								{`date/time: ${surgery.date?.split("T")[0] ?? "unknown"} / ${surgery.time ?? ""}`}
								<br />
								{`CPT/ICD: ${surgery.cptCode ?? "-"}/${surgery.icdCode ?? "-"}`}
							</Typography>
						</CardContent>
						<CardActions>
							<Button
								size="small"
								onClick={() => navigate(`/surgeryDetails/${surgery.id}`)}>
								see more details
							</Button>
						</CardActions>
					</Card>
				))
			) : (
				<Card sx={{ marginTop: "2rem" }}>
					<CardContent>
						<Typography variant="h4" sx={{ marginBottom: "1rem" }}>
							There is no surgeries yet!
						</Typography>
					</CardContent>
				</Card>
			)}
		</Container>
	);
}
