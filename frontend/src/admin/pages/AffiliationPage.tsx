import {
	Button,
	Container,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Paper,
	Skeleton,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import axiosClient from "./../../axiosClient";

/** The affiliation shape the old Node API returned. No .NET CRUD equivalent yet. */
interface AffiliationRow {
	id: number;
	name?: string;
	city?: string;
	country?: string;
	address?: string;
	institution_type?: string;
}

interface AffiliationListResponse {
	affiliations?: AffiliationRow[];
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
	// Without the prop (the router mounts this page with none) the selection lives here.
	const [localSelected, setLocalSelected] = useState<string | null>(null);
	const selectedAffiliationId = selectedProp ?? localSelected;

	// The prop carries ids as strings, the rows carry numbers; one helper keeps both callers happy.
	const selectAffiliation = (id: number | null) => {
		const next = id === null ? null : String(id);
		if (setSelectedProp) setSelectedProp(next);
		else setLocalSelected(next);
	};
	const [affiliations, setAffiliations] = useState<AffiliationRow[]>([]);
	const [loading, setLoading] = useState(true);
	const [openDeleteDialog, setOpenDeleteDialog] = useState(false);

	useEffect(() => {
		let active = true;

		const fetchData = async () => {
			try {
				const { data } = await axiosClient.get<AffiliationListResponse>(
					"affiliation"
				);
				if (active) setAffiliations(data.affiliations ?? []);
			} catch {
				// A failed load leaves the table empty rather than crashing the page.
				if (active) setAffiliations([]);
			} finally {
				if (active) setLoading(false);
			}
		};

		void fetchData();

		return () => {
			active = false;
		};
	}, []);

	const handleDeleteConfirm = async () => {
		try {
			await axiosClient.delete(`affiliation/${selectedAffiliationId}`);
			setAffiliations((prev) =>
				prev.filter((affiliation) => affiliation.id !== selectedAffiliationId)
			);
			selectAffiliation(null);
		} catch {
			// The dialog closes either way; the row stays if the delete did not happen.
		} finally {
			setOpenDeleteDialog(false);
		}
	};

	if (loading) {
		return (
			<Container>
				<Skeleton variant="rounded" height={300} />
			</Container>
		);
	}

	return (
		<Container>
			<Typography variant="h4" gutterBottom>
				Affiliations
			</Typography>
			<div style={{ marginBottom: 16 }}>
				<Button
					variant="contained"
					onClick={() => navigate("/create-affiliation")}
					sx={{ mb: 2, mr: 2 }}>
					Add Affiliation
				</Button>
				<Button
					variant="outlined"
					onClick={() => navigate("/affiliation-details")}
					disabled={!selectedAffiliationId}
					sx={{ mb: 2, mr: 2 }}>
					affiliation details
				</Button>
				<Button
					variant="outlined"
					onClick={() => navigate(`/affiliations/edit`)}
					disabled={!selectedAffiliationId}
					sx={{ mb: 2, mr: 2 }}>
					Edit
				</Button>
				<Button
					variant="outlined"
					color="error"
					onClick={() => setOpenDeleteDialog(true)}
					disabled={!selectedAffiliationId}
					sx={{ mb: 2 }}>
					Delete
				</Button>
			</div>

			<TableContainer component={Paper}>
				<Table>
					<TableHead>
						<TableRow>
							<TableCell>Name</TableCell>
							<TableCell>City</TableCell>
							<TableCell>Country</TableCell>
							<TableCell>Address</TableCell>
							<TableCell>Institution Type</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{affiliations.map((affiliation) => (
							<TableRow
								key={affiliation.id}
								onClick={() => selectAffiliation(affiliation.id)}
								selected={selectedAffiliationId === String(affiliation.id)}
								hover
								sx={{ cursor: "pointer" }}>
								<TableCell>{affiliation.name}</TableCell>
								<TableCell>{affiliation.city}</TableCell>
								<TableCell>{affiliation.country}</TableCell>
								<TableCell>{affiliation.address}</TableCell>
								<TableCell>{affiliation.institution_type}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>

			<Dialog
				open={openDeleteDialog}
				onClose={() => setOpenDeleteDialog(false)}>
				<DialogTitle>Confirm Delete</DialogTitle>
				<DialogContent>
					Are you sure you want to delete this affiliation?
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
					<Button onClick={handleDeleteConfirm} color="error" autoFocus>
						Delete
					</Button>
				</DialogActions>
			</Dialog>
		</Container>
	);
};

export default AffiliationPage;
