import { Box, Card, CardContent, Typography } from "@mui/material";

interface Requirement {
	procedureId: number | string;
	procedureName: string;
	category?: string;
	completed: number;
	required: number;
	[key: string]: unknown;
}

const Requirements = ({ requirements }: { requirements: Requirement[] }) => {
	return (
		<Box sx={{ width: "100%" }}>
			{requirements.map((requirement) => (
				<Card key={requirement.procedureId}>
					<CardContent>
						<Typography sx={{ fontWeight: "bold" }} variant="h4">
							{requirement.procedureName}
						</Typography>
						<Typography variant="h5">{`Category: ${requirement.category}`}</Typography>
						<Typography variant="h5">{`completed: ${requirement.completed}/${requirement.required}`}</Typography>
					</CardContent>
				</Card>
			))}
		</Box>
	);
};

export default Requirements;
