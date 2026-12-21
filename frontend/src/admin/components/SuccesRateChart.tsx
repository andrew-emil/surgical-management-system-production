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

/** The old Node API wrapped its payload: { success, data: [{ date, successRate }] }. */
interface SuccessRateResponse {
	success?: boolean;
	data?: Array<{ date: string; successRate: number }>;
}

const SuccessRateChart = () => {
	const [chartData, setChartData] = useState<ChartData<"line"> | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let active = true;

		const fetchChartData = async () => {
			try {
				const { data } = await axiosClient.get<SuccessRateResponse>(
					"/admin/dashboard/success-rates"
				);

				if (!active || !data.data) return;

				setChartData({
					labels: data.data.map((item) => item.date),
					datasets: [
						{
							label: "Success Rate (%)",
							data: data.data.map((item) => item.successRate),
							fill: false,
							borderColor: "rgb(75, 192, 192)",
							tension: 0.1,
						},
					],
				});
			} catch {
				// This dashboard endpoint does not exist in the .NET API yet; the card says so.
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
