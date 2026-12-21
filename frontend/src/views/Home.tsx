import {
	Alert,
	AlertTitle,
	Box,
	Button,
	Card,
	CardContent,
	Chip,
	Grid2,
	Skeleton,
	Stack,
	Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { fetchUserSurgeries } from "../services/apiSurgery";
import StarRating from "../components/StarRating";
import { useStateContext } from "../context/contextprovider";
import { getApiMessage } from "../types/errors";
import { clinicalPalette, radii, spacingScale, typeScale, type ThemeMode } from "../theme/tokens";
import { useTheme } from "@mui/material/styles";

/** One case as this screen draws it, mapped from GET /api/surgeries?mine=true. */
interface HomeSurgery {
	id: string;
	status?: string;
	name?: string;
	stars?: number;
	date?: string;
	time?: string;
	cptCode?: string;
	icdCode?: string;
	leadSurgeonName?: string;
	openSlotsCount?: number;
	totalSlots?: number;
}

const statusTone: Record<string, "success" | "warning" | "error" | "default"> = {
	Completed: "success",
	Ongoing: "warning",
	Cancelled: "error",
};

const formatDay = (value?: string) => {
	if (!value) return "Date to be set";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "Date to be set";
	return date.toLocaleDateString(undefined, {
		weekday: "short",
		day: "numeric",
		month: "short",
		year: "numeric",
	});
};

/** One quiet figure in the summary strip: a label, a number, and one line of context. */
function StatBlock({ label, value, note }: { label: string; value: string; note: string }) {
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];

	return (
		<Box
			sx={{
				backgroundColor: tokens.surface,
				borderRadius: `${radii.lg}px`,
				boxShadow: `0 1px 2px rgba(13, 27, 25, 0.04), 0 16px 40px -32px rgba(13, 27, 25, 0.35)`,
				p: `${spacingScale.lg}px`,
				minHeight: 116,
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
			}}>
			<Typography
				sx={{
					...typeScale.label,
					textTransform: "uppercase",
					color: tokens.textMuted,
				}}>
				{label}
			</Typography>
			<Typography sx={{ ...typeScale.display, fontSize: "2rem", color: tokens.textPrimary }}>
				{value}
			</Typography>
			<Typography sx={{ ...typeScale.caption, color: tokens.textSecondary }}>{note}</Typography>
		</Box>
	);
}

export default function Home() {
	const navigate = useNavigate();
	const { isAuthenticated } = useStateContext();
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];

	const surgeries = useQuery({
		queryKey: ["surgeries", "mine"],
		queryFn: async () => (await fetchUserSurgeries()) as unknown as HomeSurgery[],
		// Nothing to ask for while signed out.
		enabled: isAuthenticated,
	});

	if (surgeries.isLoading) {
		return (
			<Box>
				<Skeleton variant="rounded" height={64} sx={{ mb: 3, borderRadius: 3 }} />
				<Grid2 container spacing={2}>
					{[0, 1, 2, 3].map((key) => (
						<Grid2 key={key} size={{ xs: 12, sm: 6, md: 3 }}>
							<Skeleton variant="rounded" height={116} sx={{ borderRadius: 3 }} />
						</Grid2>
					))}
				</Grid2>
			</Box>
		);
	}

	if (surgeries.error) {
		return (
			<Alert
				severity="warning"
				action={
					<Button color="inherit" size="small" onClick={() => void surgeries.refetch()}>
						Retry
					</Button>
				}>
				<AlertTitle>Your surgeries could not be loaded</AlertTitle>
				{getApiMessage(surgeries.error, "The request failed.")}
			</Alert>
		);
	}

	const list = surgeries.data ?? [];
	const completed = list.filter((surgery) => surgery.status === "Completed").length;
	const upcoming = list.filter((surgery) => surgery.status === "Scheduled").length;
	const openSlots = list.reduce((sum, surgery) => sum + (surgery.openSlotsCount ?? 0), 0);

	return (
		<Box>
			<Box sx={{ mb: `${spacingScale.xl}px` }}>
				<Typography
					sx={{
						...typeScale.label,
						textTransform: "uppercase",
						color: tokens.primary,
						mb: 1,
					}}>
					Overview
				</Typography>
				<Typography component="h1" sx={{ ...typeScale.display, color: tokens.textPrimary }}>
					Your cases
				</Typography>
				<Typography sx={{ ...typeScale.body, color: tokens.textSecondary, mt: 1 }}>
					Everything you are leading, at a glance.
				</Typography>
			</Box>

			<Grid2 container spacing={2} sx={{ mb: `${spacingScale.xl}px` }}>
				<Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
					<StatBlock label="Total cases" value={String(list.length)} note="On your list" />
				</Grid2>
				<Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
					<StatBlock label="Scheduled" value={String(upcoming)} note="Still ahead of you" />
				</Grid2>
				<Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
					<StatBlock label="Completed" value={String(completed)} note="Closed cases" />
				</Grid2>
				<Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
					<StatBlock
						label="Open slots"
						value={String(openSlots)}
						note="Team places to fill"
					/>
				</Grid2>
			</Grid2>

			{list.length === 0 ? (
				<Card>
					<CardContent sx={{ p: `${spacingScale.xl}px` }}>
						<Typography sx={{ ...typeScale.subtitle, color: tokens.textPrimary }}>
							No cases yet
						</Typography>
						<Typography sx={{ ...typeScale.body, color: tokens.textSecondary, mt: 1 }}>
							Your surgeries will appear here once you add one.
						</Typography>
						<Button
							variant="contained"
							sx={{ mt: `${spacingScale.lg}px` }}
							onClick={() => navigate("/create_surgery")}>
							Add a surgery
						</Button>
					</CardContent>
				</Card>
			) : (
				<Grid2 container spacing={2}>
					{list.map((surgery) => (
						<Grid2 key={surgery.id} size={{ xs: 12, md: 6 }}>
							<Card
								sx={{
									height: "100%",
									transition: "transform 180ms ease, box-shadow 180ms ease",
									"&:hover": {
										transform: "translateY(-2px)",
										boxShadow: `0 2px 4px rgba(13, 27, 25, 0.05), 0 24px 48px -28px rgba(13, 27, 25, 0.35)`,
									},
								}}>
								<CardContent sx={{ p: `${spacingScale.lg}px` }}>
									<Stack
										direction="row"
										justifyContent="space-between"
										alignItems="center"
										spacing={2}>
										<Chip
											size="small"
											label={surgery.status ?? "Unknown"}
											color={statusTone[surgery.status ?? ""] ?? "default"}
											variant={surgery.status === "Scheduled" ? "outlined" : "filled"}
										/>
										<Typography
											sx={{ ...typeScale.caption, color: tokens.textMuted }}>
											{formatDay(surgery.date)}
										</Typography>
									</Stack>

									<Typography
										sx={{
											...typeScale.title,
											fontSize: "1.25rem",
											color: tokens.textPrimary,
											mt: `${spacingScale.md}px`,
										}}>
										{surgery.name}
									</Typography>

									<Stack
										direction="row"
										spacing={2}
										alignItems="center"
										sx={{ mt: 1 }}>
										<Typography
											sx={{ ...typeScale.caption, color: tokens.textSecondary }}>
											{surgery.time ?? "Time to be set"}
										</Typography>
										<Typography
											sx={{ ...typeScale.caption, color: tokens.textMuted }}>
											CPT {surgery.cptCode || "-"} / ICD {surgery.icdCode || "-"}
										</Typography>
									</Stack>

									{/* A case with no rating gets no stars: five grey outlines read as noise, not as
									    an empty state. */}
									{(surgery.stars ?? 0) > 0 && (
										<Box sx={{ mt: `${spacingScale.md}px` }}>
											<StarRating rating={surgery.stars ?? 0} />
										</Box>
									)}

									<Button
										variant="text"
										size="small"
										sx={{ mt: `${spacingScale.md}px`, ml: "-8px" }}
										onClick={() => navigate(`/surgeryDetails/${surgery.id}`)}>
										Open case
									</Button>
								</CardContent>
							</Card>
						</Grid2>
					))}
				</Grid2>
			)}
		</Box>
	);
}
