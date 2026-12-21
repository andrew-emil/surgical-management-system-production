import { Container, Skeleton, TableCell, TableRow } from "@mui/material";

export default function TableLoading() {
	return (
		<Container>
			{Array(5)
				.fill(0)
				.map((_, index) => (
					<TableRow key={index}>
						<TableCell>
							<Skeleton variant="text" />
						</TableCell>
						<TableCell>
							<Skeleton variant="text" />
						</TableCell>
						<TableCell>
							<Skeleton variant="text" />
						</TableCell>
						<TableCell>
							<Skeleton variant="text" width="60%" />
							<Skeleton variant="text" width="40%" />
						</TableCell>
						<TableCell>
							<Skeleton variant="circular" width={40} height={40} />
							<Skeleton variant="circular" width={40} height={40} />
						</TableCell>
					</TableRow>
				))}
		</Container>
	);
}
