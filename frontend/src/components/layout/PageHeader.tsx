import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";

interface PageHeaderProps {
	title: string;
	subtitle?: string;
	actions?: ReactNode;
}

/**
 * One heading per page, and the place a page puts its primary action. The `h1` lives here so no
 * screen has to remember which heading level it is allowed to use.
 */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
	return (
		<Box
			sx={{
				display: "flex",
				flexWrap: "wrap",
				gap: 2,
				alignItems: "flex-start",
				justifyContent: "space-between",
				mb: 3,
			}}>
			<Box sx={{ minWidth: 0 }}>
				<Typography component="h1" variant="h5" sx={{ fontWeight: 600 }}>
					{title}
				</Typography>
				{subtitle && (
					<Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
						{subtitle}
					</Typography>
				)}
			</Box>
			{actions && <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>{actions}</Box>}
		</Box>
	);
}
