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
	borderStrong: string;
	/** Boundary for a control that sits on the primary colour (the app bar's search field). */
	onPrimaryBorder: string;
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
		borderStrong: "#64748B",
		onPrimaryBorder: "#FFFFFF",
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
		borderStrong: "#64748B",
		onPrimaryBorder: "#64748B",
		primary: "#4C8FD6",
		primaryHover: "#63A0E2",
		secondary: "#2DD4BF",
		success: "#34D399",
		warning: "#FBBF24",
		danger: "#FB7185",
	},
};

/**
 * The rest of the design system, alongside the colour palette above: one place for the numbers
 * components used to spell out themselves. Motion values live here too, so a duration in a component
 * is a token name and not a magic number.
 */
export const spacingScale = {
	xs: 4,
	sm: 8,
	md: 16,
	lg: 24,
	xl: 32,
	xxl: 48,
} as const;

export const radii = {
	sm: 6,
	md: 10,
	lg: 14,
	pill: 999,
} as const;

export const elevation = {
	flat: "none",
	raised: "0 1px 2px rgba(15, 23, 42, 0.06)",
	overlay: "0 12px 32px rgba(15, 23, 42, 0.16)",
} as const;

export const typeScale = {
	display: { fontSize: "2rem", fontWeight: 700, letterSpacing: "-0.025em" },
	title: { fontSize: "1.375rem", fontWeight: 600, letterSpacing: "-0.015em" },
	body: { fontSize: "0.9375rem", fontWeight: 400 },
	label: { fontSize: "0.8125rem", fontWeight: 600, letterSpacing: "0.01em" },
	caption: { fontSize: "0.75rem", fontWeight: 400 },
} as const;

/**
 * The motion set the UI is allowed to use. Section 12 of the plan names each transition; this is
 * where their numbers live, and reducedMotion is what a component falls back to when the user asked
 * for less movement.
 */
export const motionTokens = {
	route: { durationMs: 220, easing: [0.16, 1, 0.3, 1] as const },
	drawer: { stiffness: 300, damping: 30, maxDurationMs: 250 },
	dialog: { enterMs: 150, exitMs: 120 },
	stagger: { stepMs: 40, itemMs: 220, maxItems: 8 },
	tableRow: { durationMs: 120 },
	counter: { durationMs: 600 },
	feedback: { durationMs: 150 },
	skeleton: { durationMs: 1200 },
} as const;

export const reducedMotion = { durationMs: 0 } as const;

export function createAppMuiTheme(mode: ThemeMode): Theme {
	const tokens = clinicalPalette[mode];
	const isDark = mode === "dark";

	return createTheme({
		palette: {
			mode,
			primary: {
				main: tokens.primary,
				dark: tokens.primaryHover,
				// The dark palette's primary is a bright accent, so its label has to be the dark
				// canvas: #F8FAFC on #4C8FD6 measures 3.23:1, #0B111E measures 5.58:1.
				contrastText: isDark ? "#0B111E" : "#F8FAFC",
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
			borderRadius: radii.md,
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
						// A form control's boundary is a non-text element, so it needs 3:1 against the
						// surface behind it. borderDefault measures 1.48:1 in light and 1.60:1 in dark;
						// borderStrong measures 4.76:1 and 3.65:1.
						"& .MuiOutlinedInput-notchedOutline": {
							borderColor: tokens.borderStrong,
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
