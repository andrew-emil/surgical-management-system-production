import * as React from "react";
import { alpha } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { PageHeader } from "../../components/layout/PageHeader";
import Paper from "@mui/material/Paper";
import Checkbox from "@mui/material/Checkbox";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import DeleteIcon from "@mui/icons-material/Delete";
import { visuallyHidden } from "@mui/utils";
import { useQuery } from "@tanstack/react-query";
import axiosClient from "../../axiosClient";
import { queryKeys } from "../../api/queryClient";
import { fetchEquipments } from "../../services/apiSurgeryEquipment";
import { FormButton } from "../../components/StyledComponents";
import EditIcon from "@mui/icons-material/Edit";

interface EquipmentRow {
  id: string | number;
  name: string;
  photo: string;
}

function descendingComparator(
  a: EquipmentRow,
  b: EquipmentRow,
  orderBy: keyof EquipmentRow
) {
  if (b[orderBy] < a[orderBy]) {
    return -1;
  }
  if (b[orderBy] > a[orderBy]) {
    return 1;
  }
  return 0;
}

function getComparator(order: "asc" | "desc", orderBy: keyof EquipmentRow) {
  return order === "desc"
    ? (a: EquipmentRow, b: EquipmentRow) => descendingComparator(a, b, orderBy)
    : (a: EquipmentRow, b: EquipmentRow) => -descendingComparator(a, b, orderBy);
}

export default function Equipments() {
  function createData(
    id: string | number,
    name: string,
    photo: string
  ): EquipmentRow {
    return {
      id,
      name,
      photo,
    };
  }

  // The list is a query against the live endpoint, and it reads the field names the API actually
  // returns: name and photoUrl. The old code called /surgery-equipments, which does not exist here,
  // and read equipment_name and photo.data off a response that never arrived.
  const equipmentsQuery = useQuery({
    queryKey: queryKeys.equipments,
    queryFn: fetchEquipments,
  });

  const rows = React.useMemo(
    () =>
      (equipmentsQuery.data ?? []).map((equipment) =>
        createData(equipment.id, equipment.name, equipment.photoUrl ?? "")
      ),
    [equipmentsQuery.data]
  );

  const headCells = [
    {
      id: "name",
      numeric: false,
      disablePadding: true,
      label: "Equipment",
    },
    {
      id: "Photo",
      numeric: true,
      disablePadding: false,
      label: "Photo",
    },
    {
      id: "edit",
      numeric: true,
      disablePadding: false,
      label: "",
    },
  ];

  interface HeadProps {
    numSelected: number;
    onRequestSort: (
      event: React.MouseEvent<unknown>,
      property: keyof EquipmentRow
    ) => void;
    onSelectAllClick: (event: React.ChangeEvent<HTMLInputElement>) => void;
    order: "asc" | "desc";
    orderBy: keyof EquipmentRow;
    rowCount: number;
  }

  function EnhancedTableHead(props: HeadProps) {
    const {
      onSelectAllClick,
      order,
      orderBy,
      numSelected,
      rowCount,
      onRequestSort,
    } = props;
    const createSortHandler =
      (property: keyof EquipmentRow) =>
      (event: React.MouseEvent<unknown>) => {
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
              inputProps={{
                "aria-label": "select all equipments",
              }}
            />
          </TableCell>
          {headCells.map((headCell) => (
            <TableCell
              key={headCell.id}
              align={headCell.numeric ? "right" : "left"}
              padding={headCell.disablePadding ? "none" : "normal"}
              sortDirection={orderBy === headCell.id ? order : false}
            >
              <TableSortLabel
                active={orderBy === headCell.id}
                direction={orderBy === headCell.id ? order : "asc"}
                onClick={createSortHandler(headCell.id as keyof EquipmentRow)}
              >
                {headCell.label}
                {orderBy === headCell.id ? (
                  <Box component="span" sx={visuallyHidden}>
                    {order === "desc"
                      ? "sorted descending"
                      : "sorted ascending"}
                  </Box>
                ) : null}
              </TableSortLabel>
            </TableCell>
          ))}
        </TableRow>
      </TableHead>
    );
  }

  function EnhancedTableToolbar(props: {
    numSelected: number;
    selected: Array<string | number>;
  }) {
    const { numSelected, selected } = props;
    return (
      <Toolbar
        sx={[
          {
            pl: { sm: 2 },
            pr: { xs: 1, sm: 1 },
          },
          numSelected > 0 && {
            bgcolor: (theme) =>
              alpha(
                theme.palette.primary.main,
                theme.palette.action.activatedOpacity
              ),
          },
        ]}
      >
        {numSelected > 0 ? (
          <Typography
            sx={{ flex: "1 1 100%" }}
            color="inherit"
            variant="subtitle1"
            component="div"
          >
            {numSelected} selected
          </Typography>
        ) : (
          <Typography
            sx={{ flex: "1 1 100%" }}
            variant="h6"
            id="tableTitle"
            component="div"
          >
            Surgical Equipments
          </Typography>
        )}
        {numSelected > 0 ? (
          <Tooltip title="Delete">
            <IconButton
              onClick={async () => {
                for (const id of selected) {
                  await axiosClient.delete(`/surgical-equipments/${id}`);
                }
                await equipmentsQuery.refetch();
              }}
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        ) : (
          <div></div>
        )}
      </Toolbar>
    );
  }

  const [order, setOrder] = React.useState<"asc" | "desc">("asc");
  const [orderBy, setOrderBy] = React.useState<keyof EquipmentRow>("name");
  const [selected, setSelected] = React.useState<Array<string | number>>([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(5);

  const handleRequestSort = (
    _event: React.MouseEvent<unknown>,
    property: keyof EquipmentRow
  ) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      const newSelected = rows.map((n) => n.id);
      setSelected(newSelected);
      return;
    }
    setSelected([]);
  };

  const handleClick = (_event: React.MouseEvent<unknown>, id: string | number) => {
    const selectedIndex = selected.indexOf(id);
    let newSelected: Array<string | number> = [];

    if (selectedIndex === -1) {
      newSelected = newSelected.concat(selected, id);
    } else if (selectedIndex === 0) {
      newSelected = newSelected.concat(selected.slice(1));
    } else if (selectedIndex === selected.length - 1) {
      newSelected = newSelected.concat(selected.slice(0, -1));
    } else if (selectedIndex > 0) {
      newSelected = newSelected.concat(
        selected.slice(0, selectedIndex),
        selected.slice(selectedIndex + 1)
      );
    }

    setSelected(newSelected);
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };


  const emptyRows =
    page > 0 ? Math.max(0, (1 + page) * rowsPerPage - rows.length) : 0;

  const visibleRows = React.useMemo<EquipmentRow[]>(
    () =>
      [...rows]
        .sort(getComparator(order, orderBy))
        .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [rows, order, orderBy, page, rowsPerPage]
  );

  const handleEditClick = (id: string | number) => {
    window.location.href = `/edit-equipment?id=${id}`;
  };

  return (
    <Box>
      <PageHeader
        title="Equipments"
        subtitle="The equipment the theatre can be booked with."
        actions={
          <FormButton
            type="submit"
            variant="contained"
            className="btn btn-black"
            href="/add-equipment"
            sx={{ width: "auto", px: 3 }}
          >
            Add Equipment
          </FormButton>
        }
      />
      <Box sx={{ width: "100%" }}>
        <Paper sx={{ width: "100%", mb: 2, overflow: "hidden" }}>
          {selected.length > 0 && (
            <EnhancedTableToolbar
              numSelected={selected.length}
              selected={selected}
            />
          )}
          <TableContainer>
            <Table
              sx={{ minWidth: 750 }}
              aria-label="Equipments"
              size="medium"
            >
              <EnhancedTableHead
                numSelected={selected.length}
                order={order}
                orderBy={orderBy}
                onSelectAllClick={handleSelectAllClick}
                onRequestSort={handleRequestSort}
                rowCount={rows.length}
              />
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} sx={{ py: 8, textAlign: "center" }}>
                      <Typography sx={{ fontWeight: 600 }}>No equipment yet</Typography>
                      <Typography color="text.secondary" sx={{ mt: 1 }}>
                        Add the equipment your theatre uses and it will appear here.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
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
                      sx={{ cursor: "pointer" }}
                    >
                      <TableCell padding="checkbox">
                        <Checkbox
                          color="primary"
                          checked={isItemSelected}
                          inputProps={{
                            "aria-labelledby": labelId,
                          }}
                        />
                      </TableCell>
                      <TableCell
                        component="th"
                        id={labelId}
                        scope="row"
                        padding="none"
                      >
                        {row.name}
                      </TableCell>
                      <TableCell align="right">
                        <img
                          src={row.photo}
                          alt="equipment"
                          style={{
                            width: "64px",
                            height: "64px",
                            objectFit: "cover",
                            borderRadius: 8,
                          }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ width: "10px" }}>
                        <IconButton
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditClick(row.id);
                          }}
                        >
                          <EditIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {rows.length > 0 && emptyRows > 0 && (
                  <TableRow style={{ height: 53 * emptyRows }}>
                    <TableCell colSpan={6} />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          {rows.length > 0 && (
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={rows.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          )}
        </Paper>
      </Box>
    </Box>
  );
}
