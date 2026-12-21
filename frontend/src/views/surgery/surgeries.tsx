import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import PostAddIcon from "@mui/icons-material/PostAdd";
import { Alert, AlertTitle } from "@mui/material";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import { alpha } from "@mui/material/styles";
import Switch from "@mui/material/Switch";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import * as React from "react";

import axiosClient from "../../axiosClient";
import { FormButton } from "../../components/StyledComponents";
import { getApiMessage } from "../../types/errors";

type Order = "asc" | "desc";

/** One row of the surgery list: the shape the old Node API returned. */
interface SurgeryRow {
	id: string;
	name?: string;
	date?: string;
	cptCode?: string;
	icdCode?: string;
	time?: string;
}


interface HeadCell {
	id: keyof SurgeryRow;
	numeric: boolean;
	disablePadding: boolean;
	label: string;
}

const headCells: HeadCell[] = [
	{ id: "name", numeric: false, disablePadding: true, label: "Surgery" },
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
				<Typography sx={{ flex: "1 1 100%" }} variant="h6" id="tableTitle" component="div">
					Surgeries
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

export default function Surgeries() {
	const [rows, setRows] = React.useState<SurgeryRow[]>([]);
	const [error, setError] = React.useState<string | null>(null);
	const [order, setOrder] = React.useState<Order>("asc");
	const [orderBy, setOrderBy] = React.useState<keyof SurgeryRow>("name");
	const [selected, setSelected] = React.useState<string[]>([]);
	const [page, setPage] = React.useState(0);
	const [dense, setDense] = React.useState(false);
	const [rowsPerPage, setRowsPerPage] = React.useState(5);

	React.useEffect(() => {
		let active = true;

		const fetchData = async () => {
			try {
				// GET /api/surgeries?mine=true; the row is mapped to what this table draws.
				const { data } = await axiosClient.get<{
					items?: Array<{
						id: string;
						title: string;
						scheduledStartAt: string;
						cptCode: string;
						icdCode: string;
					}>;
				}>("/surgeries", { params: { mine: true, pageSize: 100 } });

				if (!active) return;
				setRows(
					(data.items ?? []).map((surgery) => ({
						id: surgery.id,
						name: surgery.title,
						date: surgery.scheduledStartAt,
						cptCode: surgery.cptCode,
						icdCode: surgery.icdCode,
						time: new Date(surgery.scheduledStartAt).toLocaleTimeString([], {
							hour: "2-digit",
							minute: "2-digit",
						}),
					}))
				);
			} catch (caught) {
				if (active)
					setError(getApiMessage(caught, "The surgeries could not be loaded."));
			}
		};

		void fetchData();

		return () => {
			active = false;
		};
	}, []);

	const handleDeleteSelected = async () => {
		const ids = [...selected];
		setSelected([]);
		setRows((prev) => prev.filter((row) => !ids.includes(row.id)));

		for (const id of ids) {
			try {
				await axiosClient.delete(`/surgeries/${id}`);
			} catch (caught) {
				setError(getApiMessage(caught, "A surgery could not be deleted."));
			}
		}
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

	return (
		<Box>
			<FormButton
				type="submit"
				variant="contained"
				className="btn btn-black btn-block"
				href="/create_surgery"
				sx={{ width: "30%", marginBottom: "1rem" }}>
				Add Surgery
			</FormButton>
			{error && (
				<Alert severity="error" sx={{ marginBottom: "1rem" }}>
					<AlertTitle>Error</AlertTitle>
					{error}
				</Alert>
			)}
			<Box sx={{ width: "100%" }}>
				<Paper sx={{ width: "100%", mb: 2 }}>
					<EnhancedTableToolbar
						numSelected={selected.length}
						selected={selected}
						onDeleteSelected={() => void handleDeleteSelected()}
					/>
					<TableContainer>
						<Table
							sx={{ minWidth: 750 }}
							aria-labelledby="tableTitle"
							size={dense ? "small" : "medium"}>
							<EnhancedTableHead
								numSelected={selected.length}
								order={order}
								orderBy={orderBy}
								onSelectAllClick={handleSelectAllClick}
								onRequestSort={handleRequestSort}
								rowCount={rows.length}
							/>
							<TableBody>
								{visibleRows.map((row, index) => {
									const isItemSelected = selected.includes(row.id);
									const labelId = `enhanced-table-checkbox-${index}`;

									return (
										<TableRow
											hover
											onClick={(event) => handleClick(event, row.id)}
											role="checkbox"
											aria-checked={isItemSelected}
											tabIndex={-1}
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
												{row.name}
											</TableCell>
											<TableCell align="right">
												{row.date?.split("T")[0] ?? "-"}
											</TableCell>
											<TableCell align="right">{row.cptCode}</TableCell>
											<TableCell align="right">{row.icdCode}</TableCell>
											<TableCell align="right">{row.time}</TableCell>
											<TableCell align="right" sx={{ width: "10px" }}>
												<IconButton
													onClick={(event) => {
														event.stopPropagation();
														window.location.href = `/edit-surgery?id=${row.id}`;
													}}>
													<EditIcon />
												</IconButton>
											</TableCell>
											<TableCell align="right" sx={{ width: "10px" }}>
												<IconButton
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
								{emptyRows > 0 && (
									<TableRow style={{ height: (dense ? 33 : 53) * emptyRows }}>
										<TableCell colSpan={6} />
									</TableRow>
								)}
							</TableBody>
						</Table>
					</TableContainer>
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
				</Paper>
				<FormControlLabel
					control={
						<Switch
							checked={dense}
							onChange={(event) => setDense(event.target.checked)}
						/>
					}
					label="Dense padding"
				/>
			</Box>
		</Box>
	);
}
