import { LinearProgress, Box, Typography } from "@mui/material";

const RequirementProgress = ({ percentage }: { percentage: number }) => {
	return (
		<Box sx={{ width: "100%", position: "relative", my: 3 }}>
			<LinearProgress
				variant="determinate"
				value={percentage}
				sx={{
					height: 30,
					borderRadius: 10,
					backgroundColor: "divider",
					"& .MuiLinearProgress-bar": {
						borderRadius: 10,
						background: (theme) =>
							`linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.primary.light} 90%)`,
					},
				}}
			/>
			<Typography
				sx={{
					position: "absolute",
					left: "50%",
					transform: "translate(-50%, -50%)",
					color: "text.primary",
					fontWeight: "bold",
					textShadow: "0 1px 2px rgba(255,255,255,0.5)",
					whiteSpace: "nowrap",

					fontSize: {
						xs: "0.75rem",
						sm: "0.875rem",
						md: "1rem",
						lg: "1.1rem",
					},

					px: {
						xs: 1,
						md: 2,
					},

					top: {
						xs: "48%",
						md: "50%",
					},

					display: {
						xs: "block",
						xxs: "none",
					},
				}}>
				{`${Math.round(percentage)}% Complete`}
			</Typography>
		</Box>
	);
};

export default RequirementProgress;
