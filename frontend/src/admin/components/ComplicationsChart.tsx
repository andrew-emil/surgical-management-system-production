import { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
	Chart as ChartJS,
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend,
	type ChartData,
} from "chart.js";
import { Container, Skeleton, Typography } from "@mui/material";
import axiosClient from "../../axiosClient";

ChartJS.register(
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend
);

/** The old Node API's complication trend payload. No .NET equivalent yet. */
interface ComplicationTrendResponse {
	success?: boolean;
	data?: {
		timeSeries?: Array<{ date: string; complication: string; count: number }>;
	};
}

const getRandomColor = () => {
	const letters = "0123456789ABCDEF";
	let color = "#";
	for (let i = 0; i < 6; i += 1) {
		color += letters[Math.floor(Math.random() * 16)];
	}
	return color;
};

const ComplicationChart = () => {
	const [chartData, setChartData] = useState<ChartData<"bar"> | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let active = true;

		const fetchChartData = async () => {
			try {
				const { data } = await axiosClient.get<ComplicationTrendResponse>(
					"/admin/dashboard/complication-trends"
				);

				const timeSeries = data.data?.timeSeries;
				if (!active || !timeSeries) return;

				const dates = [...new Set(timeSeries.map((item) => item.date))].sort();
				const complicationTypes = [
					...new Set(timeSeries.map((item) => item.complication)),
				];

				const datasets = complicationTypes.map((complication) => ({
					label: complication,
					data: dates.map((date) => {
						const record = timeSeries.find(
							(item) => item.date === date && item.complication === complication
						);
						return record ? record.count : 0;
					}),
					backgroundColor: getRandomColor(),
				}));

				setChartData({ labels: dates, datasets });
			} catch {
				// The dashboard endpoint does not exist in the .NET API yet; the card says so.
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
		<Container sx={{ marginY: "2rem" }}>
			<Typography variant="h4" component="h2">
				Monthly Complications by Type
			</Typography>
			{chartData ? (
				<Bar
					data={chartData}
					options={{
						plugins: {
							title: { display: true, text: "Monthly Complications" },
							tooltip: { mode: "index", intersect: false },
							legend: { position: "top" },
						},
						responsive: true,
						scales: {
							x: { stacked: true },
							y: { stacked: true, beginAtZero: true },
						},
					}}
				/>
			) : (
				<Typography color="text.secondary">
					No complication data available yet.
				</Typography>
			)}
		</Container>
	);
};

export default ComplicationChart;
