import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import axiosClient from "../../axiosClient";
import { Container, Skeleton, Typography, useTheme } from "@mui/material";
import { chartSeries, clinicalPalette, type ThemeMode } from "../../theme/tokens";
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
	const theme = useTheme();
	const mode = theme.palette.mode as ThemeMode;
	const tokens = clinicalPalette[mode];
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
							// The API already answers a percentage (successes * 100 / total), so the
							// chart plots it as it arrives. Multiplying again drew a flat line at
							// 10,000 on a fitted 9,500-10,500 axis.
							data: data.map((item) => Number(item.successRate)),
							fill: false,
							borderColor: chartSeries[mode][0],
							backgroundColor: chartSeries[mode][0],
							tension: 0.25,
							pointRadius: 3,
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
		// The series colour comes from the active mode, so a theme switch rebuilds the series.
	}, [mode]);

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
				<Line
					data={chartData}
					options={{
						responsive: true,
						// Room above the plot so a 100% line sits inside the chart instead of on its
						// top edge, where it was drawn but invisible.
						layout: { padding: { top: 16 } },
						plugins: {
							legend: {
								labels: { color: tokens.textSecondary, boxWidth: 12, usePointStyle: true },
							},
						},
						scales: {
							x: { grid: { display: false }, ticks: { color: tokens.textMuted } },
							y: {
								// A rate has a floor and a ceiling: pinning them stops Chart.js from
								// zooming a flat 100% line into a meaningless axis.
								min: 0,
								max: 100,
								grid: { color: tokens.borderSubtle },
								ticks: { color: tokens.textMuted },
							},
						},
					}} />
			) : (
				<Typography color="text.secondary">
					No success-rate data available yet.
				</Typography>
			)}
		</Container>
	);
};

export default SuccessRateChart;
