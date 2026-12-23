import { Box, Card, CardContent, Divider, Typography } from "@mui/material";
import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchUserSurgeries } from "../../services/apiSurgery";
import { queryKeys } from "../../api/queryClient";
import { FormButton, FormContainer } from "../../components/StyledComponents";
import { PageHeader } from "../../components/layout/PageHeader";

interface SurgeryListItem {
	id: string | number;
	name?: string;
	date?: string;
	time?: string;
	stars?: number;
	[key: string]: unknown;
}

export default function RequestManagement() {
	const surgeriesQuery = useQuery({
		queryKey: queryKeys.surgeries("mine"),
		queryFn: fetchUserSurgeries,
	});
	const userSurgeries = surgeriesQuery.data ?? [];
	const navigate = useNavigate();

	return (
		<FormContainer
			sx={{
				display: "flex",
				flexDirection: "column",
				alignItems: "stretch",
				minHeight: "95vh",
				gap: 2,
				py: 4,
			}}>
			<PageHeader
				title="Requests"
				subtitle="Your cases, and the requests waiting on them."
			/>
			{userSurgeries.map((surgery: SurgeryListItem, index: number) => (
				<Card
					key={index}
					sx={{
						width: "100%",
						padding: 2,
					}}>
					<CardContent>
						<Typography variant="h6" gutterBottom>
							{surgery.name}
						</Typography>
						<Divider sx={{ mb: 2 }} />
						<Box
							display="flex"
							flexWrap="wrap"
							justifyContent="space-between"
							gap={2}>
							<Typography>
								<strong>Date:</strong>{" "}
								{new Date(String(surgery.date ?? "")).toLocaleDateString()}
							</Typography>
							<Typography>
								<strong>Time:</strong> {surgery.time}
							</Typography>
							<Typography>
								<strong>Stars:</strong> {surgery.stars}
							</Typography>
							<Typography>
								<strong>ICD Code:</strong> {String(surgery.icdCode ?? "")}
							</Typography>
							<Typography>
								<strong>CPT Code:</strong> {String(surgery.cptCode ?? "")}
							</Typography>
							<Box sx={{}}>
								<FormButton
									type="button"
									variant="contained"
									className="btn btn-black btn-block"
									onClick={() =>
										navigate(
											`/surgery-requests-management/all-requests/${surgery.id}`
										)
									}>
									Get All Requests
								</FormButton>
							</Box>
						</Box>
					</CardContent>
				</Card>
			))}
		</FormContainer>
	);
}
