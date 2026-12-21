import { createTheme, type Theme } from "@mui/material/styles";

export type ThemeMode = "light" | "dark";

export interface ClinicalPaletteTokens {
	canvas: string;
	surface: string;
	surfaceElevated: string;
	surfaceMuted: string;
	textPrimary: string;
	textSecondary: string;
	textMuted: string;
	borderSubtle: string;
	borderDefault: string;
	primary: string;
	primaryHover: string;
	secondary: string;
	success: string;
	warning: string;
	danger: string;
}

export const clinicalPalette: Record<ThemeMode, ClinicalPaletteTokens> = {
	light: {
		canvas: "#F6F8FB",
		surface: "#FFFFFF",
		surfaceElevated: "#FFFFFF",
		surfaceMuted: "#EEF2F7",
		textPrimary: "#0F172A",
		textSecondary: "#475569",
		textMuted: "#64748B",
		borderSubtle: "#E2E8F0",
		borderDefault: "#CBD5E1",
		primary: "#2362A2",
		primaryHover: "#1B4F85",
		secondary: "#0D9488",
		success: "#059669",
		warning: "#D97706",
		danger: "#E11D48",
	},
	dark: {
		canvas: "#0B111E",
		surface: "#111A2C",
		surfaceElevated: "#162238",
		surfaceMuted: "#17233A",
		textPrimary: "#F1F5F9",
		textSecondary: "#94A3B8",
		textMuted: "#64748B",
		borderSubtle: "#1E2D47",
		borderDefault: "#2A3D5E",
		primary: "#4C8FD6",
		primaryHover: "#63A0E2",
		secondary: "#2DD4BF",
		success: "#34D399",
		warning: "#FBBF24",
		danger: "#FB7185",
	},
};

export function createAppMuiTheme(mode: ThemeMode): Theme {
	const tokens = clinicalPalette[mode];
	const isDark = mode === "dark";

	return createTheme({
		palette: {
			mode,
			primary: {
				main: tokens.primary,
				dark: tokens.primaryHover,
				contrastText: "#F8FAFC",
			},
			secondary: {
				main: tokens.secondary,
				contrastText: isDark ? "#0B111E" : "#F8FAFC",
			},
			success: {
				main: tokens.success,
			},
			warning: {
				main: tokens.warning,
			},
			error: {
				main: tokens.danger,
			},
			text: {
				primary: tokens.textPrimary,
				secondary: tokens.textSecondary,
			},
			divider: tokens.borderSubtle,
			background: {
				default: tokens.canvas,
				paper: tokens.surface,
			},
		},
		shape: {
			borderRadius: 10,
		},
		typography: {
			fontFamily:
				'"Inter", "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
			h1: {
				fontWeight: 700,
				letterSpacing: "-0.025em",
			},
			h2: {
				fontWeight: 700,
				letterSpacing: "-0.02em",
			},
			h3: {
				fontWeight: 600,
				letterSpacing: "-0.015em",
			},
			button: {
				textTransform: "none",
				fontWeight: 600,
			},
		},
		components: {
			MuiCssBaseline: {
				styleOverrides: {
					body: {
						backgroundColor: tokens.canvas,
						color: tokens.textPrimary,
					},
				},
			},
			MuiPaper: {
				styleOverrides: {
					root: {
						backgroundImage: "none",
						borderColor: tokens.borderSubtle,
					},
				},
			},
			MuiCard: {
				styleOverrides: {
					root: {
						backgroundColor: tokens.surface,
						border: `1px solid ${tokens.borderSubtle}`,
						boxShadow: isDark
							? "0 1px 2px rgba(0, 0, 0, 0.35), 0 10px 28px -14px rgba(0, 0, 0, 0.55)"
							: "0 1px 2px rgba(15, 23, 42, 0.05), 0 8px 24px -12px rgba(15, 23, 42, 0.08)",
					},
				},
			},
			MuiButton: {
				styleOverrides: {
					root: {
						borderRadius: 10,
						transition:
							"transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease",
						"&:active:not(:disabled)": {
							transform: "scale(0.98)",
						},
					},
				},
			},
			MuiOutlinedInput: {
				styleOverrides: {
					root: {
						borderRadius: 10,
						"& .MuiOutlinedInput-notchedOutline": {
							borderColor: tokens.borderDefault,
						},
						"&:hover .MuiOutlinedInput-notchedOutline": {
							borderColor: tokens.primary,
						},
					},
				},
			},
			MuiTableCell: {
				styleOverrides: {
					root: {
						borderBottomColor: tokens.borderSubtle,
						fontVariantNumeric: "tabular-nums",
					},
				},
			},
			MuiTooltip: {
				styleOverrides: {
					tooltip: {
						backgroundColor: isDark ? tokens.surfaceElevated : "#0F172A",
						color: "#F8FAFC",
						border: `1px solid ${tokens.borderSubtle}`,
						fontSize: "0.75rem",
					},
				},
			},
		},
	});
}
