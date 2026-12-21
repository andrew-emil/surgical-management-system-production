import { Stack } from "@mui/material";
import { Star, StarBorder } from "@mui/icons-material";

const StarRating = ({ rating }: { rating?: number | null }) => {
	return (
		<Stack direction="row">
			{[...Array(5)].map((_, index) =>
				index < (rating ?? 0) ? (
					<Star key={index} sx={{ color: "#ffc107" }} />
				) : (
					<StarBorder key={index} sx={{ color: "#e0e0e0" }} />
				)
			)}
		</Stack>
	);
};


export default StarRating;
