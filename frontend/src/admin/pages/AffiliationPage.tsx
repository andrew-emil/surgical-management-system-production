import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../api/queryClient";
import {
	Alert,
	Box,
	Button,
	Container,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	Snackbar,
} from "@mui/material";
import { Add, Delete, Edit, InfoOutlined } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";

import { DataTable, PageHeader, type DataTableColumn } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { getApiMessage } from "../../types/errors";

/** GET /api/affiliations item (AffiliationResponseDto). */
interface AffiliationRow {
	id: number;
	name: string;
	city?: string | null;
	country?: string | null;
	logoUrl?: string | null;
}

/** The admin shell passes its own navigate and selection; the router mounts the page bare. */
interface AffiliationPageProps {
	navigate?: (path: string) => void;
	selectedAffiliationId?: number | string | null;
	setSelectedAffiliationId?: (id: string | null) => void;
}

const AffiliationPage = ({
	navigate: navigateProp,
	selectedAffiliationId: selectedProp,
	setSelectedAffiliationId: setSelectedProp,
}: AffiliationPageProps = {}) => {
	const routerNavigate = useNavigate();
	const navigate = navigateProp ?? ((path: string) => routerNavigate(path));
	const [pendingDelete, setPendingDelete] = useState<AffiliationRow | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [toast, setToast] = useState<{ message: string; severity: "success" | "error" } | null>(
		null
	);

	// The list is a query; a delete invalidates it so the table shows the server's answer.
	const queryClient = useQueryClient();
	const affiliationsQuery = useQuery({
		queryKey: queryKeys.affiliations,
		queryFn: async () => {
			// The live surface is /api/affiliations and it answers a bare array; the old code called
			// the singular /affiliation (404) and read .affiliations off the response.
			const { data } = await axiosClient.get<
				AffiliationRow[] | { affiliations?: AffiliationRow[] }
			>("/affiliations");
			return Array.isArray(data) ? data : (data.affiliations ?? []);
		},
	});
	const affiliations = affiliationsQuery.data ?? [];
	const loading = affiliationsQuery.isPending;
	const loadError = affiliationsQuery.error
		? getApiMessage(affiliationsQuery.error, "The affiliations could not be loaded.")
		: null;
	const load = () => queryClient.invalidateQueries({ queryKey: queryKeys.affiliations });

	const handleDelete = async () => {
		if (!pendingDelete) return;
		setDeleting(true);
		try {
			await axiosClient.delete(`/affiliations/${pendingDelete.id}`);
			setToast({ message: `${pendingDelete.name} was deleted.`, severity: "success" });
			if (String(selectedProp ?? "") === String(pendingDelete.id)) setSelectedProp?.(null);
			setPendingDelete(null);
			await load();
		} catch (caught) {
			setToast({
				message: getApiMessage(caught, "The affiliation could not be deleted."),
				severity: "error",
			});
		} finally {
			setDeleting(false);
		}
	};

	const columns: Array<DataTableColumn<AffiliationRow>> = [
		{ key: "name", header: "Name", render: (row) => row.name },
		{ key: "city", header: "City", render: (row) => row.city || "N/A" },
		{ key: "country", header: "Country", render: (row) => row.country || "N/A" },
		{
			key: "actions",
			header: "Actions",
			align: "center",
			render: (row) => (
				<Box sx={{ display: "flex", gap: 1, justifyContent: "center" }}>
					<IconButton
						aria-label={`Details for ${row.name}`}
						onClick={() => navigate(`/admin/affiliation-details?id=${row.id}`)}>
						<InfoOutlined color="primary" />
					</IconButton>
					<IconButton
						aria-label={`Edit ${row.name}`}
						onClick={() => navigate(`/admin/affiliations/edit?id=${row.id}`)}>
						<Edit color="primary" />
					</IconButton>
					<IconButton
						aria-label={`Delete ${row.name}`}
						onClick={() => setPendingDelete(row)}>
						<Delete color="error" />
					</IconButton>
				</Box>
			),
		},
	];

	return (
		<Container>
			<Box sx={{ mt: 2 }}>
				<PageHeader
					title="Affiliations"
					subtitle="The institutions surgeries are recorded against."
					actions={
						<Button
							variant="contained"
							startIcon={<Add />}
							onClick={() => navigate("/admin/create-affiliation")}>
							Add Affiliation
						</Button>
					}
				/>
			</Box>

			<DataTable
				columns={columns}
				rows={affiliations}
				getRowId={(row) => row.id}
				loading={loading}
				error={loadError}
				onRetry={() => void load()}
				emptyMessage="No affiliations yet."
			/>

			<Dialog open={pendingDelete !== null} onClose={() => setPendingDelete(null)}>
				<DialogTitle>Delete affiliation</DialogTitle>
				<DialogContent>
					{pendingDelete
						? `Delete ${pendingDelete.name}? Departments and surgeries that point at it are not deleted with it.`
						: ""}
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setPendingDelete(null)}>Cancel</Button>
					<Button color="error" disabled={deleting} onClick={() => void handleDelete()}>
						Delete
					</Button>
				</DialogActions>
			</Dialog>

			<Snackbar
				open={toast !== null}
				autoHideDuration={4000}
				onClose={(_event, reason) => {
					if (reason !== "clickaway") setToast(null);
				}}>
				<Alert
					severity={toast?.severity ?? "success"}
					variant="filled"
					onClose={() => setToast(null)}
					action={
						<Button color="inherit" size="small" onClick={() => setToast(null)}>
							Close
						</Button>
					}>
					{toast?.message}
				</Alert>
			</Snackbar>
		</Container>
	);
};

export default AffiliationPage;
