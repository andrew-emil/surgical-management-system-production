import { useState } from "react";
import {
	Alert,
	Box,
	Card,
	CardActionArea,
	CardContent,
	CircularProgress,
	Container,
	Grid2,
	Snackbar,
	TextField,
	Typography,
} from "@mui/material";
import DescriptionIcon from "@mui/icons-material/Description";
import GridOnIcon from "@mui/icons-material/GridOn";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";

import { PageHeader } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

type ExportFormat = "csv" | "pdf" | "excel";

interface SnackbarState {
	open: boolean;
	message: string;
	severity: "success" | "error";
}

const ReportsPanel = () => {
	const [startDate, setStartDate] = useState("2025-01-01");
	const [endDate, setEndDate] = useState(
		new Date().toISOString().split("T")[0] ?? ""
	);
	const [loadingFormat, setLoadingFormat] = useState<ExportFormat | null>(null);
	const [snackbar, setSnackbar] = useState<SnackbarState>({
		open: false,
		message: "",
		severity: "success",
	});

	const handleCloseSnackbar = () => {
		setSnackbar((prev) => ({ ...prev, open: false }));
	};

	const handleExport = async (format: ExportFormat) => {
		if (new Date(startDate) > new Date(endDate)) {
			setSnackbar({
				open: true,
				message: "Start date must be before end date.",
				severity: "error",
			});
			return;
		}

		setLoadingFormat(format);
		const url = `/admin/export?format=${format}&startDate=${startDate}&endDate=${endDate}`;

		try {
			const response = await axiosClient.get<Blob>(url, {
				responseType: "blob",
			});

			const filename =
				format === "csv"
					? "report.csv"
					: format === "pdf"
						? "Report.pdf"
						: "report.xlsx";

			const downloadUrl = window.URL.createObjectURL(response.data);
			const link = document.createElement("a");
			link.href = downloadUrl;
			link.download = filename;
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.URL.revokeObjectURL(downloadUrl);

			setSnackbar({
				open: true,
				message: "Download started!",
				severity: "success",
			});
		} catch (caught) {
			setSnackbar({
				open: true,
				message: getApiMessage(caught, "Error exporting the log."),
				severity: "error",
			});
		} finally {
			setLoadingFormat(null);
		}
	};

	const reports: Array<{
		format: ExportFormat;
		label: string;
		icon: React.ReactNode;
	}> = [
		{
			format: "csv",
			label: "CSV Report",
			icon: <DescriptionIcon fontSize="large" />,
		},
		{
			format: "pdf",
			label: "PDF Report",
			icon: <PictureAsPdfIcon fontSize="large" />,
		},
		{
			format: "excel",
			label: "Excel Report",
			icon: <GridOnIcon fontSize="large" />,
		},
	];

	return (
		<Container>
			<PageHeader title="Reports" subtitle="Export the surgery record for a date range." />
			<Box sx={{ mb: 2, display: "flex", gap: 2, justifyContent: "center" }}>
				<TextField
					label="Start Date"
					type="date"
					value={startDate}
					onChange={(event) => setStartDate(event.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="End Date"
					type="date"
					value={endDate}
					onChange={(event) => setEndDate(event.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</Box>

			<Grid2 container spacing={2}>
				{reports.map((report) => (
					<Grid2 size={{ xs: 12, sm: 4 }} key={report.format}>
						<Card>
							<CardActionArea
								onClick={() => void handleExport(report.format)}
								disabled={loadingFormat !== null}>
								<CardContent
									sx={{
										textAlign: "center",
										position: "relative",
										minHeight: 100,
									}}>
									{loadingFormat === report.format ? (
										<CircularProgress />
									) : (
										report.icon
									)}
									<Typography variant="h6" component="div" sx={{ mt: 1 }}>
										{report.label}
									</Typography>
								</CardContent>
							</CardActionArea>
						</Card>
					</Grid2>
				))}
			</Grid2>

			<Snackbar
				open={snackbar.open}
				autoHideDuration={3000}
				onClose={handleCloseSnackbar}>
				<Alert
					onClose={handleCloseSnackbar}
					severity={snackbar.severity}
					sx={{ width: "100%" }}>
					{snackbar.message}
				</Alert>
			</Snackbar>
		</Container>
	);
};

export default ReportsPanel;
