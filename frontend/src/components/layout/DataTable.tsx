import type { ReactNode } from "react";
import {
	Alert,
	Box,
	Button,
	Skeleton,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from "@mui/material";

export interface DataTableColumn<T> {
	/** Stable key for React; also what the cell renders unless `render` says otherwise. */
	key: string;
	header: string;
	render: (row: T) => ReactNode;
	align?: "left" | "center" | "right";
	width?: number | string;
}

interface DataTableProps<T> {
	columns: Array<DataTableColumn<T>>;
	rows: T[];
	getRowId: (row: T) => string | number;
	loading?: boolean;
	error?: string | null;
	onRetry?: () => void;
	emptyMessage?: string;
	/** Rendered under the table: pagination, counts, whatever the screen needs. */
	footer?: ReactNode;
}

/**
 * One table for every list screen, with the three states a list actually has. Screens pass columns
 * and rows; the loading, empty and error presentations are not each screen's problem.
 */
export function DataTable<T>({
	columns,
	rows,
	getRowId,
	loading = false,
	error = null,
	onRetry,
	emptyMessage = "Nothing here yet.",
	footer,
}: DataTableProps<T>) {
	if (error) {
		return (
			<Alert
				severity="error"
				action={
					onRetry ? (
						<Button color="inherit" size="small" onClick={onRetry}>
							Retry
						</Button>
					) : undefined
				}>
				{error}
			</Alert>
		);
	}

	return (
		<Box>
			<TableContainer>
				<Table size="medium" aria-busy={loading}>
					<TableHead>
						<TableRow>
							{columns.map((column) => (
								<TableCell
									key={column.key}
									align={column.align}
									sx={{ width: column.width, fontWeight: 600, whiteSpace: "nowrap" }}>
									{column.header}
								</TableCell>
							))}
						</TableRow>
					</TableHead>
					<TableBody>
						{loading &&
							Array.from({ length: 5 }).map((_, index) => (
								<TableRow key={`skeleton-${index}`}>
									{columns.map((column) => (
										<TableCell key={column.key}>
											<Skeleton variant="text" width="80%" />
										</TableCell>
									))}
								</TableRow>
							))}

						{!loading &&
							rows.map((row) => (
								<TableRow
									key={getRowId(row)}
									hover
									sx={{ animation: "fadeIn 120ms ease-out both" }}>
									{columns.map((column) => (
										<TableCell key={column.key} align={column.align}>
											{column.render(row)}
										</TableCell>
									))}
								</TableRow>
							))}

						{!loading && rows.length === 0 && (
							<TableRow>
								<TableCell colSpan={columns.length}>
									<Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
										{emptyMessage}
									</Typography>
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</TableContainer>
			{/* A pager over zero rows is a control with nothing to control, and it reads as a page
			    that loaded badly. The footer only appears once there is something to page through. */}
			{footer && !loading && rows.length > 0 && <Box sx={{ mt: 2 }}>{footer}</Box>}
		</Box>
	);
}
