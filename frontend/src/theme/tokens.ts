import { createTheme, type Theme } from "@mui/material/styles";

export type ThemeMode = "light" | "dark";

/**
 * The one place a colour is written down. The direction is a calm clinical surface: warm paper in
 * light mode, deep ink in dark mode, and a single teal primary that carries every accent, so the
 * product reads as one medical tool rather than a stack of default components.
 */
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
	/** Boundary for a control that sits on the primary colour. */
	onPrimaryBorder: string;
	primary: string;
	primaryHover: string;
	/** A wash of the primary, for a selected row or a quiet accent block. */
	primaryWash: string;
	secondary: string;
	success: string;
	warning: string;
	danger: string;
}

export const clinicalPalette: Record<ThemeMode, ClinicalPaletteTokens> = {
	light: {
		canvas: "#F5F7F5",
		surface: "#FFFFFF",
		surfaceElevated: "#FFFFFF",
		surfaceMuted: "#EDF2F0",
		textPrimary: "#0D1B19",
		textSecondary: "#475955",
		// 5.22:1 on white and 4.85:1 on the canvas; the previous #6B7C78 measured 4.39:1 on white,
		// which is under 4.5:1 for the 11px labels the dashboard uses it on.
		textMuted: "#5F706C",
		borderSubtle: "#E3EAE7",
		borderDefault: "#CBD6D2",
		borderStrong: "#6B7C78",
		onPrimaryBorder: "#FFFFFF",
		primary: "#0E6E64",
		primaryHover: "#0A544C",
		primaryWash: "#E4F1EE",
		secondary: "#3C5B86",
		success: "#1E7F5C",
		warning: "#B45309",
		danger: "#B42318",
	},
	dark: {
		canvas: "#0A1211",
		surface: "#101A19",
		surfaceElevated: "#16221F",
		surfaceMuted: "#16211F",
		textPrimary: "#ECF3F1",
		textSecondary: "#9DB0AD",
		textMuted: "#7A8C89",
		borderSubtle: "#1D2B28",
		borderDefault: "#2A3A36",
		borderStrong: "#6B7C78",
		onPrimaryBorder: "#0A1211",
		primary: "#57CDB6",
		primaryHover: "#6FDCC7",
		primaryWash: "#12312C",
		secondary: "#93B4E6",
		success: "#34D399",
		warning: "#F5B544",
		danger: "#FB7185",
	},
};

/**
 * Categorical colours for charts, derived from the primary and the neutral ramp so a chart cannot
 * invent its own bright green. Ordered by how often a series appears: the first two carry most
 * charts.
 */
export const chartSeries: Record<ThemeMode, string[]> = {
	light: ["#0E6E64", "#3C5B86", "#1E7F5C", "#B45309", "#6B7C78", "#8B5CF6"],
	dark: ["#57CDB6", "#93B4E6", "#34D399", "#F5B544", "#7A8C89", "#A78BFA"],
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
	xl: 40,
	xxl: 64,
} as const;

export const radii = {
	sm: 8,
	md: 12,
	lg: 18,
	xl: 24,
	pill: 999,
} as const;

export const elevation = {
	flat: "none",
	raised: "0 1px 2px rgba(13, 27, 25, 0.05)",
	/** The resting shadow of a card: a soft lift with no visible border. */
	soft: "0 1px 2px rgba(13, 27, 25, 0.04), 0 12px 32px -20px rgba(13, 27, 25, 0.28)",
	overlay: "0 18px 48px -24px rgba(13, 27, 25, 0.35)",
} as const;

/**
 * Four sizes, no more: 32 / 20 / 16 / 13, plus a 12px uppercase label for table heads and
 * overlines. Weight and colour carry the rest of the hierarchy, so nothing has to be invented
 * per screen.
 */
export const typeScale = {
	display: { fontSize: "2rem", fontWeight: 650, letterSpacing: "-0.03em", lineHeight: 1.15 },
	title: { fontSize: "1.25rem", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.3 },
	subtitle: { fontSize: "1rem", fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.4 },
	body: { fontSize: "1rem", fontWeight: 400, lineHeight: 1.6 },
	label: { fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.08em" },
	caption: { fontSize: "0.8125rem", fontWeight: 400, lineHeight: 1.5 },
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
	card: { durationMs: 180 },
	counter: { durationMs: 600 },
	feedback: { durationMs: 150 },
	skeleton: { durationMs: 1200 },
} as const;

export const reducedMotion = { durationMs: 0 } as const;

export function createAppMuiTheme(mode: ThemeMode): Theme {
	const tokens = clinicalPalette[mode];
	const isDark = mode === "dark";
	const onPrimary = isDark ? tokens.canvas : tokens.onPrimaryBorder;

	return createTheme({
		palette: {
			mode,
			primary: {
				main: tokens.primary,
				dark: tokens.primaryHover,
				// The dark palette's primary is a bright accent, so its label has to be the dark
				// canvas: #F8FAFC on #57CDB6 measures 1.9:1, the canvas measures 10.4:1.
				contrastText: onPrimary,
			},
			secondary: {
				main: tokens.secondary,
				contrastText: onPrimary,
			},
			success: { main: tokens.success },
			warning: { main: tokens.warning },
			error: { main: tokens.danger },
			text: {
				primary: tokens.textPrimary,
				secondary: tokens.textSecondary,
				disabled: tokens.textMuted,
			},
			divider: tokens.borderSubtle,
			background: {
				default: tokens.canvas,
				paper: tokens.surface,
			},
			action: {
				hover: tokens.surfaceMuted,
				selected: tokens.primaryWash,
			},
		},
		shape: {
			borderRadius: radii.md,
		},
		typography: {
			fontFamily:
				'"Inter", "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
			h1: typeScale.display,
			h2: typeScale.display,
			h3: typeScale.title,
			h4: typeScale.title,
			h5: typeScale.title,
			h6: typeScale.subtitle,
			subtitle1: typeScale.subtitle,
			subtitle2: { ...typeScale.label, letterSpacing: "0.06em" },
			body1: typeScale.body,
			body2: typeScale.caption,
			caption: typeScale.caption,
			overline: { ...typeScale.label, textTransform: "uppercase" },
			button: {
				textTransform: "none",
				fontWeight: 600,
				letterSpacing: 0,
			},
		},
		components: {
			MuiCssBaseline: {
				styleOverrides: {
					body: {
						backgroundColor: tokens.canvas,
						color: tokens.textPrimary,
						WebkitFontSmoothing: "antialiased",
					},
					"@keyframes dialog-in": {
						from: { opacity: 0, transform: "scale(0.99) translateY(4px)" },
						to: { opacity: 1, transform: "none" },
					},
				},
			},
			// Section 12: a dialog fades in over 150ms and out over 120ms, with a 4px scale so it
			// arrives rather than appears. MUI's Fade has no scale, so the scale is a keyframe on the
			// paper that runs once when the paper mounts; the exit stays a plain fade.
			MuiDialog: {
				defaultProps: {
					transitionDuration: {
						enter: motionTokens.dialog.enterMs,
						exit: motionTokens.dialog.exitMs,
					},
				},
				styleOverrides: {
					paper: {
						animation: `dialog-in ${motionTokens.dialog.enterMs}ms cubic-bezier(0.16, 1, 0.3, 1)`,
					},
				},
			},
			// One slow pulse, no shimmer sweep.
			MuiSkeleton: {
				styleOverrides: {
					root: {
						animationDuration: `${motionTokens.skeleton.durationMs}ms`,
					},
				},
			},
			MuiPaper: {
				styleOverrides: {
					root: {
						backgroundImage: "none",
						borderColor: tokens.borderSubtle,
					},
					rounded: { borderRadius: radii.lg },
				},
			},
			// A card is a surface, not a box: no border, a soft shadow, room to breathe.
			MuiCard: {
				styleOverrides: {
					root: {
						backgroundColor: tokens.surface,
						border: "none",
						borderRadius: radii.lg,
						boxShadow: isDark
							? "0 1px 2px rgba(0, 0, 0, 0.4), 0 16px 36px -24px rgba(0, 0, 0, 0.8)"
							: elevation.soft,
					},
				},
			},
			MuiAppBar: {
				styleOverrides: {
					root: {
						backgroundColor: tokens.surface,
						color: tokens.textPrimary,
						backgroundImage: "none",
						borderBottom: `1px solid ${tokens.borderSubtle}`,
					},
				},
			},
			// A persistent drawer, so its open and close is a width change, not a slide: the spring is
			// the easing (a critically damped curve, no bounce past the edge) and the cap is
			// motionTokens.drawer.maxDurationMs.
			MuiDrawer: {
				styleOverrides: {
					paper: {
						backgroundColor: tokens.surface,
						borderRight: `1px solid ${tokens.borderSubtle}`,
						transition: `width ${motionTokens.drawer.maxDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
					},
				},
			},
			MuiListItemButton: {
				styleOverrides: {
					root: {
						borderRadius: radii.md,
						marginInline: spacingScale.sm,
						marginBlock: 2,
						color: tokens.textSecondary,
						transition: `background-color ${motionTokens.card.durationMs}ms ease, color ${motionTokens.card.durationMs}ms ease`,
						"& .MuiListItemIcon-root": { color: "inherit", minWidth: 40 },
						"&:hover": {
							backgroundColor: tokens.surfaceMuted,
							color: tokens.textPrimary,
						},
						"&.active, &[aria-current='page']": {
							backgroundColor: tokens.primaryWash,
							color: tokens.primary,
							"& .MuiListItemIcon-root": { color: tokens.primary },
						},
					},
				},
			},
			MuiButton: {
				styleOverrides: {
					root: {
						borderRadius: radii.pill,
						paddingInline: spacingScale.lg,
						paddingBlock: spacingScale.sm + 2,
						transition:
							"transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease",
						"&:active:not(:disabled)": {
							transform: "scale(0.98)",
						},
					},
					outlined: {
						borderColor: tokens.borderDefault,
					},
				},
			},
			// Every text field, select and date picker reads as a bordered box rather than an underline.
			// The app's forms use variant="standard" almost everywhere, so the standard input is the one
			// that needs the box; the outlined variant gets the same surface so the two agree.
			MuiInput: {
				styleOverrides: {
					root: {
						backgroundColor: tokens.surface,
						borderRadius: radii.md,
						border: `1px solid ${tokens.borderStrong}`,
						paddingInline: spacingScale.md,
						paddingBlock: spacingScale.sm,
						transition: "border-color 150ms ease-out, box-shadow 150ms ease-out",
						// The standard variant's underline is what the box replaces.
						"&:before, &:after": { display: "none" },
						"&:hover:not(.Mui-disabled)": { borderColor: tokens.primary },
						"&.Mui-focused": {
							borderColor: tokens.primary,
							boxShadow: "0 0 0 3px var(--ring-focus)",
						},
						"&.Mui-error": { borderColor: tokens.danger },
						"&.Mui-disabled": { opacity: 0.6 },
					},
					input: { padding: "6px 0" },
				},
			},
			// The box needs its label outside it: MUI's standard label sits on the underline, which the
			// box now covers, so the label goes above the field as static text. That is also how the
			// labelled boxes on most modern forms read.
			MuiInputLabel: {
				styleOverrides: {
					standard: {
						position: "static",
						transform: "none",
						marginBottom: spacingScale.xs + 2,
						fontSize: "0.8125rem",
						fontWeight: 600,
						letterSpacing: "0.01em",
						"&.MuiInputLabel-shrink": {
							transform: "none",
						},
						"&.Mui-focused": { color: tokens.primary },
						"&.Mui-error": { color: tokens.danger },
					},
				},
			},
			MuiOutlinedInput: {
				styleOverrides: {
					root: {
						borderRadius: radii.md,
						backgroundColor: tokens.surface,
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
			MuiChip: {
				styleOverrides: {
					root: {
						borderRadius: radii.pill,
						height: 26,
						fontWeight: 600,
						fontSize: "0.8125rem",
					},
					outlined: {
						borderColor: tokens.borderSubtle,
						color: tokens.textSecondary,
					},
				},
			},
			// Cleaner tables: no grid lines, small uppercase labels, one quiet divider per row and a
			// hover that reads as a surface change rather than a highlight.
			MuiTableHead: {
				styleOverrides: {
					root: {
						"& .MuiTableCell-root": {
							borderBottom: `1px solid ${tokens.borderSubtle}`,
							// textMuted fails 4.5:1 at 12px on both surfaces (3.9:1 light, 4.2:1 dark);
							// textSecondary measures 6.6:1 and 6.9:1.
							color: tokens.textSecondary,
							fontSize: "0.75rem",
							fontWeight: 600,
							letterSpacing: "0.08em",
							textTransform: "uppercase",
							paddingTop: spacingScale.md,
							paddingBottom: spacingScale.md,
							backgroundColor: "transparent",
						},
					},
				},
			},
			MuiTableCell: {
				styleOverrides: {
					root: {
						borderBottom: `1px solid ${tokens.borderSubtle}`,
						fontVariantNumeric: "tabular-nums",
						paddingTop: spacingScale.md + 4,
						paddingBottom: spacingScale.md + 4,
					},
				},
			},
			MuiTableRow: {
				styleOverrides: {
					root: {
						transition: `background-color ${motionTokens.tableRow.durationMs}ms ease`,
						"&:hover": { backgroundColor: tokens.surfaceMuted },
						"&:last-of-type .MuiTableCell-root": { borderBottom: "none" },
					},
				},
			},
			MuiTooltip: {
				styleOverrides: {
					tooltip: {
						backgroundColor: isDark ? tokens.surfaceElevated : tokens.textPrimary,
						color: isDark ? tokens.textPrimary : tokens.surface,
						border: "none",
						fontSize: "0.75rem",
						borderRadius: radii.sm,
						paddingBlock: spacingScale.sm,
						paddingInline: spacingScale.md,
					},
				},
			},
			MuiDivider: {
				styleOverrides: {
					root: { borderColor: tokens.borderSubtle },
				},
			},
		},
	});
}
