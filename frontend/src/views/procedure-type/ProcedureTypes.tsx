import { Add, Delete, Edit } from "@mui/icons-material";
import {
	Button,
	Container,
	IconButton,
} from "@mui/material";
import { useState } from "react";
import { useLoaderData, useNavigate, useNavigation } from "react-router";
import { DataTable, PageHeader } from "../../components/layout";
import FeedbackForm from "../../components/FeedbackForm";
import TableLoading from "../../components/TableLoading";
import { deleteProcedureType } from "../../services/apiProcedureType";
import type { ProcedureType } from "../../types/api";

const ProcedureTypePage = () => {
	// The loader answers with either { procedureTypes } or { error }; treating that union as an
	// array is what made this page crash with "t.map is not a function" on a cold load.
	const loaderData = useLoaderData() as
		| { procedureTypes?: ProcedureType[]; error?: string }
		| undefined;
	const loaderError = loaderData && "error" in loaderData ? loaderData.error : "";
	const procedureTypes = loaderData?.procedureTypes ?? [];
	const [loading, setLoading] = useState(false);
	const [ProcedureTypeState, setProcedureTypes] = useState<ProcedureType[]>(procedureTypes);
	const [feedback, setFeedback] = useState({ error: loaderError ?? "", message: "" });
	const navigate = useNavigate();
	const navigation = useNavigation();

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
		setProcedureTypes((prev) => prev.filter((type) => type.id !== id));
		setLoading(false);
	};

	if (navigation.state === "loading") {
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
				rows={ProcedureTypeState}
				getRowId={(proc: ProcedureType) => proc.id}
				emptyMessage="No procedure types yet."
			/>
		</Container>
	);
};

export default ProcedureTypePage;
