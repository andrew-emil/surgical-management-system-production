import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../api/queryClient";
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
import { Box, Container, Skeleton, Typography, useTheme } from "@mui/material";
import axiosClient from "../../axiosClient";
import {
	chartSeries,
	clinicalPalette,
	spacingScale,
	typeScale,
	type ThemeMode,
} from "../../theme/tokens";

ChartJS.register(
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend
);

const ComplicationChart = () => {
	// Series colours come from the token ramp; a random colour per render made the chart the only
	// place in the app with colours nobody chose.
	const theme = useTheme();
	const mode = theme.palette.mode as ThemeMode;
	const tokens = clinicalPalette[mode];
	const series = chartSeries[mode];
	// A React Query now: the card owns its loading and empty states, and a remount inside the stale
	// window does not re-fetch the same points.
	const trendsQuery = useQuery({
		queryKey: queryKeys.complicationTrends,
		queryFn: async () => {
			const { data } = await axiosClient.get<
				Array<{ date: string; complication: string; count: number }>
			>("/dashboard/complication-trends");
			return Array.isArray(data) ? data : [];
		},
	});

	const chartData = useMemo<ChartData<"bar"> | null>(() => {
		const timeSeries = trendsQuery.data ?? [];
		if (timeSeries.length === 0) return null;

		const dates = [...new Set(timeSeries.map((item) => item.date))].sort();
		const complicationTypes = [...new Set(timeSeries.map((item) => item.complication))];

		const datasets = complicationTypes.map((complication, index) => ({
			label: complication,
			data: dates.map((date) => {
				const record = timeSeries.find(
					(item) => item.date === date && item.complication === complication
				);
				return record ? record.count : 0;
			}),
			backgroundColor: series[index % series.length],
			borderRadius: 6,
			maxBarThickness: 42,
		}));

		return { labels: dates, datasets };
		// The series ramp follows the active mode, so a theme switch rebuilds the bars.
	}, [trendsQuery.data, series]);

	if (trendsQuery.isPending) {
		return (
			<Container>
				<Skeleton variant="rectangular" height={500} sx={{ marginY: "1rem" }} />
			</Container>
		);
	}

	return (
		<Box sx={{ py: `${spacingScale.lg}px` }}>
			<Typography component="h2" sx={{ ...typeScale.title, mb: `${spacingScale.md}px` }}>
				Monthly complications by type
			</Typography>
			{chartData ? (
				<Bar
				role="img"
				aria-label="Complication counts by type"
					data={chartData}
					options={{
						plugins: {
							tooltip: { mode: "index", intersect: false },
							legend: {
								position: "top",
								align: "end",
								labels: {
									color: tokens.textSecondary,
									boxWidth: 10,
									usePointStyle: true,
								},
							},
						},
						responsive: true,
						scales: {
							x: {
								stacked: true,
								grid: { display: false },
								ticks: { color: tokens.textMuted },
							},
							y: {
								stacked: true,
								beginAtZero: true,
								grid: { color: tokens.borderSubtle },
								ticks: { color: tokens.textMuted },
							},
						},
					}}
				/>
			) : (
				<Typography sx={{ ...typeScale.body, color: "text.secondary" }}>
					No complication data available yet.
				</Typography>
			)}
		</Box>
	);
};

export default ComplicationChart;
