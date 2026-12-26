import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { spacingScale, typeScale } from "../../theme/tokens";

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
				gap: `${spacingScale.md}px`,
				alignItems: "flex-end",
				justifyContent: "space-between",
				mb: `${spacingScale.xl}px`,
			}}>
			<Box sx={{ minWidth: 0 }}>
				<Typography component="h1" sx={{ ...typeScale.display }}>
					{title}
				</Typography>
				{subtitle && (
					<Typography sx={{ ...typeScale.body, color: "text.secondary", mt: 1 }}>
						{subtitle}
					</Typography>
				)}
			</Box>
			{actions && (
				<Box sx={{ display: "flex", gap: `${spacingScale.sm}px`, flexWrap: "wrap" }}>
					{actions}
				</Box>
			)}
		</Box>
	);
}
