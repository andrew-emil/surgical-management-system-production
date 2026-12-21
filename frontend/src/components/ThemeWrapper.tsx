import { useLayoutEffect, useMemo, type ReactNode } from "react";
import { CssBaseline, GlobalStyles } from "@mui/material";
import { StyledEngineProvider, ThemeProvider } from "@mui/material/styles";
import { MotionConfig } from "motion/react";
import { useStateContext } from "../context/contextprovider";
import { createAppMuiTheme, type ThemeMode } from "../theme/tokens";

interface ThemeWrapperProps {
	children: ReactNode;
}

export const ThemeWrapper = ({ children }: ThemeWrapperProps) => {
	const { settings } = useStateContext();
	const mode: ThemeMode = settings?.theme === "dark" ? "dark" : "light";

	useLayoutEffect(() => {
		const root = document.documentElement;
		root.classList.toggle("dark", mode === "dark");
		root.dataset.theme = mode;
		root.style.colorScheme = mode;
	}, [mode]);

	const theme = useMemo(() => createAppMuiTheme(mode), [mode]);

	return (
		<StyledEngineProvider enableCssLayer>
			<GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
			<ThemeProvider theme={theme}>
				<CssBaseline />
				<MotionConfig reducedMotion="user">{children}</MotionConfig>
			</ThemeProvider>
		</StyledEngineProvider>
	);
};
