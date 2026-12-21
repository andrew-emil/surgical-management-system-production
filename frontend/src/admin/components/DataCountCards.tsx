import { useEffect, useState } from "react";
import {
	Alert,
	AlertTitle,
	Box,
	Card,
	CardContent,
	Container,
	Grid2,
	Skeleton,
	Typography,
} from "@mui/material";
import BusinessIcon from "@mui/icons-material/Business";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import PeopleIcon from "@mui/icons-material/People";

import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";
import { CountUp } from "../../components/ui/MotionPrimitives";

/** The old Node API's dashboard counters. No .NET equivalent yet (see docs/PLAN.md section 10). */
interface DashboardCounts {
	doctorsCount?: number;
	affiliationCount?: number;
	consultantCount?: number;
}

const DataCountCard = () => {
	const [dataCount, setDataCount] = useState<DashboardCounts | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		axiosClient
			.get<DashboardCounts>("admin/dashboard/data-count")
			.then(({ data }) => {
				if (active) setDataCount(data);
			})
			.catch((caught: unknown) => {
				if (active) setError(getApiMessage(caught, "The counts could not be loaded."));
			})
			.finally(() => {
				if (active) setLoading(false);
			});

		return () => {
			active = false;
		};
	}, []);

	if (loading) {
		return (
			<Container
				sx={{
					marginY: "2rem",
					display: "flex",
					justifyContent: "center",
					alignItems: "center",
				}}>
				<Grid2 container spacing={2}>
					{[1, 2, 3].map((_, index) => (
						<Grid2 sx={{ width: "15rem" }} key={index}>
							<Skeleton variant="rectangular" width="100%" height={140} />
						</Grid2>
					))}
				</Grid2>
			</Container>
		);
	}

	if (error || !dataCount) {
		return (
			<Container
				sx={{
					marginY: "2rem",
					display: "flex",
					justifyContent: "flex-start",
					alignItems: "center",
				}}>
				<Alert severity="error" sx={{ marginY: "1rem", width: "20rem" }}>
					<AlertTitle>Error</AlertTitle>
					{error ?? "The counts could not be loaded."}
				</Alert>
			</Container>
		);
	}

	const cardData = [
		{
			title: "Doctors",
			count: dataCount.doctorsCount ?? 0,
			icon: <LocalHospitalIcon fontSize="large" sx={{ marginRight: 1 }} />,
		},
		{
			title: "Affiliations",
			count: dataCount.affiliationCount ?? 0,
			icon: <BusinessIcon fontSize="large" sx={{ marginRight: 1 }} />,
		},
		{
			title: "Consultants",
			count: dataCount.consultantCount ?? 0,
			icon: <PeopleIcon fontSize="large" sx={{ marginRight: 1 }} />,
		},
	];

	return (
		<Container
			sx={{
				marginY: "2rem",
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
			}}>
			<Grid2 container spacing={2}>
				{cardData.map((card, index) => (
					<Grid2 sx={{ width: "15rem" }} key={index}>
						<Card
							sx={{
								minHeight: 150,
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
							}}>
							<CardContent>
								<Box display="flex" flexDirection="column" alignItems="center">
									{card.icon}
									<Typography
										variant="subtitle1"
										color="text.secondary"
										sx={{ marginTop: 1 }}>
										{card.title}
									</Typography>
									<Typography
										variant="h4"
										component="p"
										sx={{ fontWeight: "bold", marginTop: 1 }}>
										<CountUp value={card.count} />
									</Typography>
								</Box>
							</CardContent>
						</Card>
					</Grid2>
				))}
			</Grid2>
		</Container>
	);
};

export default DataCountCard;
