import { Add, Delete, Edit } from "@mui/icons-material";
import {
	Box,
	Button,
	Container,
	IconButton,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography
} from "@mui/material";
import { useState } from "react";
import { useLoaderData, useNavigate, useNavigation } from "react-router";
import FeedbackForm from "../../components/FeedbackForm";
import TableLoading from "../../components/TableLoading";
import { deleteProcedureType } from "../../services/apiProcedureType";
import type { ProcedureType } from "../../types/api";

const ProcedureTypePage = () => {
	const procedureTypes = (useLoaderData() ?? []) as ProcedureType[];
	const [loading, setLoading] = useState(false);
	const [ProcedureTypeState, setProcedureTypes] = useState<ProcedureType[]>(procedureTypes);
	const [feedback, setFeedback] = useState({ error: "", message: "" });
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
			<Box display="flex" justifyContent="space-between" mb={2} mt={4}>
				<Typography variant="h4">Procedure Types</Typography>
				<Button
					variant="contained"
					color="primary"
					startIcon={<Add />}
					onClick={handleAdd}
					loading={loading}>
					Add
				</Button>
			</Box>

			<TableContainer component={Paper}>
				<Table>
					<TableHead>
						<TableRow>
							<TableCell>Name</TableCell>
							<TableCell>Category</TableCell>
							<TableCell align="right">Actions</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{ProcedureTypeState.map((proc: ProcedureType) => (
							<TableRow key={proc.id}>
								<TableCell>{proc.name}</TableCell>
								<TableCell>{String((proc as { category?: string }).category ?? "N/A")}</TableCell>

								<TableCell align="right">
									<IconButton
										onClick={() => handleEdit(proc.id)}
										disabled={loading}>
										<Edit color="primary" />
									</IconButton>
									<IconButton
										onClick={() => handleDelete(proc.id)}
										disabled={loading}>
										<Delete color="error" />
									</IconButton>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Container>
	);
};

export default ProcedureTypePage;
