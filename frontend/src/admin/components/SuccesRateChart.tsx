import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import axiosClient from "../../axiosClient";
import { Container, Skeleton, Typography } from "@mui/material";
import type { ChartData } from "chart.js";

import {
	Chart as ChartJS,
	CategoryScale,
	LinearScale,
	PointElement,
	LineElement,
	Title,
	Tooltip,
	Legend,
} from "chart.js";

ChartJS.register(
	CategoryScale,
	LinearScale,
	PointElement,
	LineElement,
	Title,
	Tooltip,
	Legend
);

const SuccessRateChart = () => {
	const [chartData, setChartData] = useState<ChartData<"line"> | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let active = true;

		const fetchChartData = async () => {
			try {
				// GET /api/dashboard/success-rates answers a flat list of monthly points.
				const { data } = await axiosClient.get<
					Array<{ date: string; totalOutcomes: number; successes: number; successRate: number }>
				>("/dashboard/success-rates");

				if (!active || !Array.isArray(data) || data.length === 0) return;

				setChartData({
					labels: data.map((item) => item.date),
					datasets: [
						{
							label: "Success Rate (%)",
							data: data.map((item) => Number(item.successRate) * 100),
							fill: false,
							borderColor: "rgb(75, 192, 192)",
							tension: 0.1,
						},
					],
				});
			} catch {
				// No chart data: the card says so rather than drawing an empty axis.
				if (active) setChartData(null);
			} finally {
				if (active) setLoading(false);
			}
		};

		void fetchChartData();

		return () => {
			active = false;
		};
	}, []);

	if (loading) {
		return (
			<Container>
				<Skeleton variant="rectangular" height={500} sx={{ marginY: "1rem" }} />
			</Container>
		);
	}

	return (
		<Container>
			<Typography variant="h4" component="h2">
				Surgery Success Rates Over Time
			</Typography>
			{chartData ? (
				<Line data={chartData} />
			) : (
				<Typography color="text.secondary">
					No success-rate data available yet.
				</Typography>
			)}
		</Container>
	);
};

export default SuccessRateChart;
