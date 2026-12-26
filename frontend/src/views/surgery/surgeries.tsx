import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import PostAddIcon from "@mui/icons-material/PostAdd";
import { Alert, AlertTitle } from "@mui/material";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Checkbox from "@mui/material/Checkbox";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import { alpha, useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Skeleton from "@mui/material/Skeleton";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import * as React from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../axiosClient";
import { queryKeys } from "../../api/queryClient";
import { FormButton } from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";
import { clinicalPalette, radii, spacingScale, typeScale, type ThemeMode } from "../../theme/tokens";
import { StaggerItem, StaggerList } from "../../components/ui/MotionPrimitives";

type Order = "asc" | "desc";

/** One row of the surgery list: the shape the old Node API returned. */
interface SurgeryRow {
	id: string;
	name?: string;
	status?: string;
	date?: string;
	cptCode?: string;
	icdCode?: string;
	time?: string;
}

/** A date as a person reads it, without the wrapping a raw ISO string causes in a narrow column. */
const formatDate = (value?: string) => {
	if (!value) return "-";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "-";
	return date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
};

const statusTone: Record<string, "success" | "warning" | "error" | "default"> = {
	Completed: "success",
	Ongoing: "warning",
	Cancelled: "error",
};


interface HeadCell {
	id: keyof SurgeryRow;
	numeric: boolean;
	disablePadding: boolean;
	label: string;
}

const headCells: HeadCell[] = [
	{ id: "name", numeric: false, disablePadding: true, label: "Surgery" },
	{ id: "status", numeric: false, disablePadding: false, label: "Status" },
	{ id: "date", numeric: true, disablePadding: false, label: "date" },
	{ id: "cptCode", numeric: true, disablePadding: false, label: "cpt" },
	{ id: "icdCode", numeric: true, disablePadding: false, label: "icd" },
	{ id: "time", numeric: true, disablePadding: false, label: "time" },
];

// Pure comparators at module scope: inside the component they were recreated every render, which
// is what the exhaustive-deps warning was pointing at.
function descendingComparator(a: SurgeryRow, b: SurgeryRow, orderBy: keyof SurgeryRow) {
	const left = String(a[orderBy] ?? "");
	const right = String(b[orderBy] ?? "");
	if (right < left) return -1;
	if (right > left) return 1;
	return 0;
}

function getComparator(order: Order, orderBy: keyof SurgeryRow) {
	return order === "desc"
		? (a: SurgeryRow, b: SurgeryRow) => descendingComparator(a, b, orderBy)
		: (a: SurgeryRow, b: SurgeryRow) => -descendingComparator(a, b, orderBy);
}

interface EnhancedTableHeadProps {
	numSelected: number;
	onRequestSort: (event: React.MouseEvent<unknown>, property: keyof SurgeryRow) => void;
	onSelectAllClick: (event: React.ChangeEvent<HTMLInputElement>) => void;
	order: Order;
	orderBy: keyof SurgeryRow;
	rowCount: number;
}

function EnhancedTableHead({
	onSelectAllClick,
	order,
	orderBy,
	numSelected,
	rowCount,
	onRequestSort,
}: EnhancedTableHeadProps) {
	const createSortHandler =
		(property: keyof SurgeryRow) => (event: React.MouseEvent<unknown>) => {
			onRequestSort(event, property);
		};

	return (
		<TableHead>
			<TableRow>
				<TableCell padding="checkbox">
					<Checkbox
						color="primary"
						indeterminate={numSelected > 0 && numSelected < rowCount}
						checked={rowCount > 0 && numSelected === rowCount}
						onChange={onSelectAllClick}
						inputProps={{ "aria-label": "select all surgeries" }}
					/>
				</TableCell>
				{headCells.map((headCell) => (
					<TableCell
						key={headCell.id}
						align={headCell.numeric ? "right" : "left"}
						padding={headCell.disablePadding ? "none" : "normal"}
						sortDirection={orderBy === headCell.id ? order : false}>
						<TableSortLabel
							active={orderBy === headCell.id}
							direction={orderBy === headCell.id ? order : "asc"}
							onClick={createSortHandler(headCell.id)}>
							{headCell.label}
							{orderBy === headCell.id ? (
								<Box component="span" sx={visuallyHidden}>
									{order === "desc" ? "sorted descending" : "sorted ascending"}
								</Box>
							) : null}
						</TableSortLabel>
					</TableCell>
				))}
			</TableRow>
		</TableHead>
	);
}

interface EnhancedTableToolbarProps {
	numSelected: number;
	selected: string[];
	onDeleteSelected: () => void;
}

function EnhancedTableToolbar({
	numSelected,
	onDeleteSelected,
}: EnhancedTableToolbarProps) {
	return (
		<Toolbar
			sx={[
				{ pl: { sm: 2 }, pr: { xs: 1, sm: 1 } },
				numSelected > 0 && {
					bgcolor: (theme) =>
						alpha(theme.palette.primary.main, theme.palette.action.activatedOpacity),
				},
			]}>
			{numSelected > 0 ? (
				<Typography
					sx={{ flex: "1 1 100%" }}
					color="inherit"
					variant="subtitle1"
					component="div">
					{numSelected} selected
				</Typography>
			) : (
				<Typography
					sx={{ flex: "1 1 100%", color: "text.secondary" }}
					variant="body2"
					id="tableTitle"
					component="div">
					Select a case to act on it.
				</Typography>
			)}
			{numSelected > 0 ? (
				<Tooltip title="Delete">
					<IconButton onClick={onDeleteSelected}>
						<DeleteIcon />
					</IconButton>
				</Tooltip>
			) : (
				<div />
			)}
		</Toolbar>
	);
}

/**
 * One case as a card. At 390 a seven-column table can only be read by dragging it sideways, so the
 * same row becomes a card: the name and status first, the four facts as labelled pairs, the two
 * actions last. Same data, same selection, same actions.
 */
function SurgeryCard({
	row,
	selected,
	onToggle,
	onEdit,
	onPost,
}: {
	row: SurgeryRow;
	selected: boolean;
	onToggle: () => void;
	onEdit: () => void;
	onPost: () => void;
}) {
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];

	const facts: Array<{ label: string; value?: string }> = [
		{ label: "Date", value: formatDate(row.date) },
		{ label: "Time", value: row.time },
		{ label: "CPT", value: row.cptCode },
		{ label: "ICD", value: row.icdCode },
	];

	return (
		<Box
			role="checkbox"
			aria-checked={selected}
			aria-label={row.name ?? "Surgery"}
			tabIndex={0}
			onClick={onToggle}
			onKeyDown={(event) => {
				if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					onToggle();
				}
			}}
			sx={{
				border: "1px solid",
				borderColor: selected ? tokens.primary : tokens.borderDefault,
				borderRadius: `${radii.lg}px`,
				backgroundColor: tokens.surface,
				p: `${spacingScale.md}px`,
				cursor: "pointer",
			}}>
			<Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
				<Checkbox
					color="primary"
					checked={selected}
					onClick={(event) => event.stopPropagation()}
					onChange={onToggle}
					inputProps={{ "aria-label": `select ${row.name ?? "surgery"}` }}
					sx={{ ml: -1, mt: -0.5 }}
				/>
				<Box sx={{ flexGrow: 1, minWidth: 0 }}>
					<Typography sx={{ ...typeScale.subtitle, color: tokens.textPrimary }}>
						{row.name}
					</Typography>
					<Box sx={{ mt: 0.5 }}>
						<Chip
							size="small"
							label={row.status ?? "Unknown"}
							color={statusTone[row.status ?? ""] ?? "default"}
							variant={row.status === "Scheduled" ? "outlined" : "filled"}
						/>
					</Box>
				</Box>
			</Box>

			<Box
				sx={{
					display: "grid",
					gridTemplateColumns: "1fr 1fr",
					gap: 1.5,
					mt: `${spacingScale.md}px`,
				}}>
				{facts.map((fact) => (
					<Box key={fact.label}>
						<Typography
							sx={{
								...typeScale.label,
								textTransform: "uppercase",
								color: tokens.textSecondary,
							}}>
							{fact.label}
						</Typography>
						<Typography sx={{ ...typeScale.body, color: tokens.textPrimary }}>
							{fact.value || "-"}
						</Typography>
					</Box>
				))}
			</Box>

			<Box
				sx={{
					display: "flex",
					justifyContent: "flex-end",
					gap: 0.5,
					mt: `${spacingScale.sm}px`,
					pt: `${spacingScale.sm}px`,
					borderTop: "1px solid",
					borderColor: tokens.borderDefault,
				}}>
				<IconButton
					aria-label={`Edit ${row.name ?? "surgery"}`}
					onClick={(event) => {
						event.stopPropagation();
						onEdit();
					}}>
					<EditIcon />
				</IconButton>
				<IconButton
					aria-label={`Post-surgery outcome for ${row.name ?? "surgery"}`}
					onClick={(event) => {
						event.stopPropagation();
						onPost();
					}}>
					<PostAddIcon />
				</IconButton>
			</Box>
		</Box>
	);
}

export default function Surgeries() {
	// The list is a query; selection, sorting and the page are the table's own state.
	const queryClient = useQueryClient();
	const surgeriesQuery = useQuery({
		queryKey: queryKeys.surgeries("mine"),
		queryFn: async () => {
			// GET /api/surgeries?mine=true; the row is mapped to what this table draws.
			const { data } = await axiosClient.get<{
				items?: Array<{
					id: string;
					title: string;
					status: string;
					scheduledStartAt: string;
					cptCode: string;
					icdCode: string;
				}>;
			}>("/surgeries", { params: { mine: true, pageSize: 100 } });

			return (data.items ?? []).map((surgery) => ({
				id: surgery.id,
				name: surgery.title,
				status: surgery.status,
				date: surgery.scheduledStartAt,
				cptCode: surgery.cptCode,
				icdCode: surgery.icdCode,
				time: new Date(surgery.scheduledStartAt).toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
				}),
			}));
		},
	});

	const rows = React.useMemo<SurgeryRow[]>(
		() => surgeriesQuery.data ?? [],
		[surgeriesQuery.data]
	);
	const loading = surgeriesQuery.isPending;
	const error = surgeriesQuery.error
		? getApiMessage(surgeriesQuery.error, "The surgeries could not be loaded.")
		: null;

	const [order, setOrder] = React.useState<Order>("asc");
	const [orderBy, setOrderBy] = React.useState<keyof SurgeryRow>("name");
	const [selected, setSelected] = React.useState<string[]>([]);
	const [page, setPage] = React.useState(0);
	const [rowsPerPage, setRowsPerPage] = React.useState(5);

	const handleDeleteSelected = async () => {
		const ids = [...selected];
		setSelected([]);

		for (const id of ids) {
			try {
				await axiosClient.delete(`/surgeries/${id}`);
			} catch {
				// The query below reports whatever the server ends up holding.
			}
		}
		await queryClient.invalidateQueries({ queryKey: queryKeys.surgeries("mine") });
	};

	const handleRequestSort = (
		_event: React.MouseEvent<unknown>,
		property: keyof SurgeryRow
	) => {
		const isAsc = orderBy === property && order === "asc";
		setOrder(isAsc ? "desc" : "asc");
		setOrderBy(property);
	};

	const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
		if (event.target.checked) {
			setSelected(rows.map((row) => row.id));
			return;
		}
		setSelected([]);
	};

	const handleClick = (_event: React.MouseEvent<unknown>, id: string) => {
		setSelected((prev) =>
			prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]
		);
	};

	const emptyRows =
		page > 0 ? Math.max(0, (1 + page) * rowsPerPage - rows.length) : 0;

	const visibleRows = React.useMemo(
		() =>
			[...rows]
				.sort(getComparator(order, orderBy))
				.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
		[rows, order, orderBy, page, rowsPerPage]
	);

	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];
	// Below sm the table is replaced by cards; the table itself needs 750px to be readable.
	const isCompact = useMediaQuery(theme.breakpoints.down("sm"));

	return (
		<Box>
			<Box
				sx={{
					display: "flex",
					flexWrap: "wrap",
					gap: 2,
					alignItems: "flex-end",
					justifyContent: "space-between",
					mb: `${spacingScale.xl}px`,
				}}>
				<Box>
					<Typography
						sx={{
							...typeScale.label,
							textTransform: "uppercase",
							color: tokens.primary,
							mb: 1,
						}}>
						Surgery
					</Typography>
					<Typography component="h1" sx={{ ...typeScale.display, color: tokens.textPrimary }}>
						Cases
					</Typography>
					<Typography sx={{ ...typeScale.body, color: tokens.textSecondary, mt: 1 }}>
						{rows.length} {rows.length === 1 ? "case" : "cases"} on your list.
					</Typography>
				</Box>
				<FormButton
					type="submit"
					variant="contained"
					className="btn btn-black"
					href="/create_surgery"
					sx={{ width: "auto", px: 3, alignSelf: "center" }}>
					Add Surgery
				</FormButton>
			</Box>

			{error && (
				<Alert
					severity="error"
					sx={{ marginBottom: `${spacingScale.lg}px` }}
					action={
						<Button
							color="inherit"
							size="small"
							onClick={() => void surgeriesQuery.refetch()}>
							Retry
						</Button>
					}>
					<AlertTitle>Error</AlertTitle>
					{error}
				</Alert>
			)}

			<Box sx={{ width: "100%" }}>
				<Paper
					sx={{
						width: "100%",
						mb: 2,
						borderRadius: `${radii.lg}px`,
						border: "none",
						overflow: "hidden",
					}}>
					{selected.length > 0 && (
						<EnhancedTableToolbar
							numSelected={selected.length}
							selected={selected}
							onDeleteSelected={() => void handleDeleteSelected()}
						/>
					)}
					{isCompact && (
						<StaggerList
							style={{
								display: "flex",
								flexDirection: "column",
								gap: `${spacingScale.md}px`,
								padding: spacingScale.sm * 2,
							}}>
							{loading &&
								[0, 1, 2].map((key) => (
									<Skeleton key={`card-loading-${key}`} variant="rounded" height={190} />
								))}
							{!loading && !error && rows.length === 0 && (
								<Box sx={{ py: 6, textAlign: "center" }}>
									<Typography sx={{ ...typeScale.subtitle, color: tokens.textPrimary }}>
										No cases yet
									</Typography>
									<Typography sx={{ ...typeScale.body, color: tokens.textSecondary, mt: 1 }}>
										Add your first surgery and it will appear here.
									</Typography>
								</Box>
							)}
							{!loading &&
								visibleRows.map((row, index) => (
									<StaggerItem key={row.id} index={index}>
										<SurgeryCard
											row={row}
											selected={selected.includes(row.id)}
											onToggle={() =>
												handleClick({} as React.MouseEvent<unknown>, row.id)
											}
											onEdit={() => {
												window.location.href = `/edit-surgery?id=${row.id}`;
											}}
											onPost={() => {
												window.location.href = `/post-surgery?id=${row.id}`;
											}}
										/>
									</StaggerItem>
								))}
						</StaggerList>
					)}
					{!isCompact && (
					<TableContainer>
						<Table
							sx={{ minWidth: 750 }}
							aria-label="Surgeries"
							size="medium">
							<EnhancedTableHead
								numSelected={selected.length}
								order={order}
								orderBy={orderBy}
								onSelectAllClick={handleSelectAllClick}
								onRequestSort={handleRequestSort}
								rowCount={rows.length}
							/>
							<TableBody>
								{loading &&
									[0, 1, 2].map((key) => (
										<TableRow key={`loading-${key}`}>
											<TableCell padding="checkbox" />
											<TableCell colSpan={8}>
												<Skeleton variant="text" height={28} />
											</TableCell>
										</TableRow>
									))}
								{!loading && !error && rows.length === 0 && (
									<TableRow>
										<TableCell colSpan={9} sx={{ py: 8, textAlign: "center" }}>
											<Typography
												sx={{ ...typeScale.subtitle, color: tokens.textPrimary }}>
												No cases yet
											</Typography>
											<Typography
												sx={{ ...typeScale.body, color: tokens.textSecondary, mt: 1 }}>
												Add your first surgery and it will appear here.
											</Typography>
											<FormButton
												type="submit"
												variant="contained"
												className="btn btn-black"
												href="/create_surgery"
												sx={{ mt: `${spacingScale.lg}px`, width: "auto", px: 3 }}>
												Add Surgery
											</FormButton>
										</TableCell>
									</TableRow>
								)}
								{!loading && visibleRows.map((row, index) => {
									const isItemSelected = selected.includes(row.id);
									const labelId = `enhanced-table-checkbox-${index}`;

									return (
										<TableRow
											hover
											onClick={(event) => handleClick(event, row.id)}
											key={row.id}
											selected={isItemSelected}
											sx={{ cursor: "pointer" }}>
											<TableCell padding="checkbox">
												<Checkbox
													color="primary"
													checked={isItemSelected}
													inputProps={{ "aria-labelledby": labelId }}
												/>
											</TableCell>
											<TableCell
												component="th"
												id={labelId}
												scope="row"
												padding="none">
												<Typography
													sx={{
														...typeScale.subtitle,
														color: tokens.textPrimary,
														pr: 2,
													}}>
													{row.name}
												</Typography>
											</TableCell>
											<TableCell>
												<Chip
													size="small"
													label={row.status ?? "Unknown"}
													color={statusTone[row.status ?? ""] ?? "default"}
													variant={
														row.status === "Scheduled" ? "outlined" : "filled"
													}
												/>
											</TableCell>
											<TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
												{formatDate(row.date)}
											</TableCell>
											<TableCell align="right">{row.cptCode}</TableCell>
											<TableCell align="right">{row.icdCode}</TableCell>
											<TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
												{row.time}
											</TableCell>
											<TableCell align="right" sx={{ width: "10px" }}>
												<IconButton
													aria-label={`Edit case ${row.name ?? row.id}`}
													onClick={(event) => {
														event.stopPropagation();
														window.location.href = `/edit-surgery?id=${row.id}`;
													}}>
													<EditIcon />
												</IconButton>
											</TableCell>
											<TableCell align="right" sx={{ width: "10px" }}>
												<IconButton
													aria-label={`Post case ${row.name ?? row.id}`}
													onClick={(event) => {
														event.stopPropagation();
														window.location.href = `/post-surgery?id=${row.id}`;
													}}>
													<PostAddIcon />
												</IconButton>
											</TableCell>
										</TableRow>
									);
								})}
								{!loading && rows.length > 0 && emptyRows > 0 && (
									<TableRow style={{ height: 53 * emptyRows }}>
										<TableCell colSpan={9} />
									</TableRow>
								)}
							</TableBody>
						</Table>
					</TableContainer>
					)}
					<Box
						sx={{
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							justifyContent: "flex-end",
							px: `${spacingScale.md}px`,
							borderTop: "1px solid",
							borderColor: "divider",
						}}>
						<TablePagination
							rowsPerPageOptions={[5, 10, 25]}
							component="div"
							count={rows.length}
							rowsPerPage={rowsPerPage}
							page={page}
							onPageChange={(_event, newPage) => setPage(newPage)}
							onRowsPerPageChange={(event) => {
								setRowsPerPage(Number.parseInt(event.target.value, 10));
								setPage(0);
							}}
						/>
					</Box>
				</Paper>
			</Box>
		</Box>
	);
}
