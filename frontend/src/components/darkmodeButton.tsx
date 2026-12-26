import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useStateContext } from "../context/contextprovider";

interface DarkModeButtonProps {
	className?: string;
	/**
	 * Just the switch, no label: the bar at phone width has no room for the words, but the toggle
	 * still has to be reachable there instead of living only inside the overflow menu.
	 */
	compact?: boolean;
}

export default function DarkModeButton({ className = "", compact = false }: DarkModeButtonProps) {
	const { setSettings, settings } = useStateContext();
	const prefersReduced = useReducedMotion();
	const isDarkMode = settings?.theme === "dark";

	const handleToggle = () => {
		const updateSettings = setSettings as (
			next: string | { theme?: string; language?: string }
		) => void;
		updateSettings(isDarkMode ? "light" : "dark");
	};

	const thumbTransition = prefersReduced
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 520, damping: 34, mass: 0.85 };

	const iconTransition = prefersReduced
		? { duration: 0 }
		: { duration: 0.15, ease: [0.16, 1, 0.3, 1] as const };

	return (
		<motion.button
			type="button"
			onClick={handleToggle}
			whileTap={prefersReduced ? undefined : { scale: 0.97 }}
			transition={{ duration: 0.12 }}
			aria-pressed={isDarkMode}
			// The name carries the visible words as well as the action: axe flags a name that does not
			// contain the text on screen (label-content-name-mismatch).
			aria-label={
				isDarkMode ? "Dark Mode: switch to light mode" : "Light Mode: switch to dark mode"
			}
			className={`group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-line bg-surface text-xs font-medium text-ink shadow-surface transition-colors duration-150 hover:border-line-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
				compact ? "justify-center p-1" : "py-1 pl-1 pr-3"
			} ${className}`}>
			<span
				className={`relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 ring-1 ring-inset transition-colors duration-200 ${
					isDarkMode
						? "bg-brand-soft ring-brand/30 group-hover:ring-brand/50"
						: "bg-surface-muted ring-line group-hover:ring-line-default"
				}`}>
				<motion.span
					layout={!prefersReduced}
					transition={thumbTransition}
					className={`flex h-5 w-5 items-center justify-center rounded-full shadow-sm ${
						isDarkMode
							? "ml-auto bg-brand text-on-accent"
							: "mr-auto bg-surface text-amber-600 ring-1 ring-black/5"
					}`}>
					<AnimatePresence mode="popLayout" initial={false}>
						{isDarkMode ? (
							<motion.span
								key="dark-icon"
								initial={prefersReduced ? false : { opacity: 0, rotate: -24, scale: 0.78 }}
								animate={{ opacity: 1, rotate: 0, scale: 1 }}
								exit={prefersReduced ? undefined : { opacity: 0, rotate: 24, scale: 0.78 }}
								transition={iconTransition}
								className="flex items-center justify-center">
								<DarkModeRounded sx={{ fontSize: 13 }} />
							</motion.span>
						) : (
							<motion.span
								key="light-icon"
								initial={prefersReduced ? false : { opacity: 0, rotate: 24, scale: 0.78 }}
								animate={{ opacity: 1, rotate: 0, scale: 1 }}
								exit={prefersReduced ? undefined : { opacity: 0, rotate: -24, scale: 0.78 }}
								transition={iconTransition}
								className="flex items-center justify-center">
								<LightModeRounded sx={{ fontSize: 13 }} />
							</motion.span>
						)}
					</AnimatePresence>
				</motion.span>
			</span>
			{!compact && (
				<span className="select-none whitespace-nowrap tracking-tight text-ink-secondary transition-colors duration-150 group-hover:text-ink">
					{isDarkMode ? "Dark Mode" : "Light Mode"}
				</span>
			)}
		</motion.button>
	);
}
