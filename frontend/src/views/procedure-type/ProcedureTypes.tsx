import { Add, Delete, Edit } from "@mui/icons-material";
import {
	Button,
	Container,
	IconButton,
} from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DataTable, PageHeader } from "../../components/layout";
import FeedbackForm from "../../components/FeedbackForm";
import TableLoading from "../../components/TableLoading";
import { deleteProcedureType, getAllProcedureTypes } from "../../services/apiProcedureType";
import { queryKeys } from "../../api/queryClient";
import type { ProcedureType } from "../../types/api";

const ProcedureTypePage = () => {
	// The list is a React Query: the route no longer has a loader, and a delete invalidates the
	// query instead of patching local state that the server would disagree with on the next load.
	const queryClient = useQueryClient();
	const [loading, setLoading] = useState(false);
	const [feedback, setFeedback] = useState({ error: "", message: "" });
	const navigate = useNavigate();

	const procedureTypesQuery = useQuery({
		queryKey: queryKeys.procedureTypes,
		queryFn: async () => {
			const result = await getAllProcedureTypes();
			if ("error" in result) throw new Error(result.error);
			return result.procedureTypes;
		},
	});

	const handleAdd = () => navigate("/procedure-types/add");
	const handleEdit = (id: number | string) =>
		navigate(`/procedure-types/edit?id=${id}`);

	const handleDelete = async (id: number) => {
		setLoading(true);
		const response = await deleteProcedureType(id);
		if ("error" in response) {
			setFeedback({ message: "", error: response.error });
			setLoading(false);
			return;
		}
		setFeedback({ message: response.message, error: "" });
		await queryClient.invalidateQueries({ queryKey: queryKeys.procedureTypes });
		setLoading(false);
	};

	if (procedureTypesQuery.isPending) {
		return <TableLoading />;
	}

	return (
		<Container maxWidth="lg">
			<FeedbackForm actionData={feedback} />
			<PageHeader
				title="Procedure Types"
				actions={
					<Button
						variant="contained"
						color="primary"
						startIcon={<Add />}
						onClick={handleAdd}
						loading={loading}>
						Add
					</Button>
				}
			/>

			<DataTable
				columns={[
					{ key: "name", header: "Name", render: (proc: ProcedureType) => proc.name },
					{
						key: "category",
						header: "Category",
						render: (proc: ProcedureType) =>
							String((proc as { category?: string }).category ?? "N/A"),
					},
					{
						key: "actions",
						header: "Actions",
						align: "right",
						render: (proc: ProcedureType) => (
							<>
								<IconButton onClick={() => handleEdit(proc.id)} disabled={loading} aria-label="Edit">
									<Edit color="primary" />
								</IconButton>
								<IconButton onClick={() => handleDelete(proc.id)} disabled={loading} aria-label="Delete">
									<Delete color="error" />
								</IconButton>
							</>
						),
					},
				]}
				rows={procedureTypesQuery.data ?? []}
				getRowId={(proc: ProcedureType) => proc.id}
				error={procedureTypesQuery.error?.message ?? null}
				onRetry={() => void procedureTypesQuery.refetch()}
				emptyMessage="No procedure types yet."
			/>
		</Container>
	);
};

export default ProcedureTypePage;
