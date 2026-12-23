import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import { AnimatePresence, motion } from "motion/react";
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
	const isDarkMode = settings?.theme === "dark";

	const handleToggle = () => {
		const updateSettings = setSettings as (
			next: string | { theme?: string; language?: string }
		) => void;
		updateSettings(isDarkMode ? "light" : "dark");
	};

	return (
		<button
			type="button"
			onClick={handleToggle}
			aria-pressed={isDarkMode}
			// The name carries the visible words as well as the action: axe flags a name that does not
			// contain the text on screen (label-content-name-mismatch).
			aria-label={
				isDarkMode ? "Dark Mode: switch to light mode" : "Light Mode: switch to dark mode"
			}
			className={`tactile-press group inline-flex items-center gap-2.5 rounded-full border border-line bg-surface text-xs font-medium text-ink shadow-surface hover:border-line-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand ${
				compact ? "justify-center p-1.5" : "px-3 py-1.5"
			} ${className}`}>
			<span className="relative flex h-6 w-11 items-center rounded-full bg-surface-muted p-0.5 ring-1 ring-inset ring-line transition-colors duration-200 group-hover:ring-line-strong">
				<motion.span
					layout
					transition={{ type: "spring", stiffness: 520, damping: 34 }}
					className={`flex h-5 w-5 items-center justify-center rounded-full shadow-sm ${
						isDarkMode
							? "ml-auto bg-brand text-on-accent"
							: "mr-auto bg-surface text-amber-600"
					}`}>
					<AnimatePresence mode="popLayout" initial={false}>
						{isDarkMode ? (
							<motion.span
								key="dark-icon"
								initial={{ opacity: 0, rotate: -35, scale: 0.7 }}
								animate={{ opacity: 1, rotate: 0, scale: 1 }}
								exit={{ opacity: 0, rotate: 35, scale: 0.7 }}
								transition={{ duration: 0.16 }}
								className="flex items-center justify-center">
								<DarkModeRounded sx={{ fontSize: 14 }} />
							</motion.span>
						) : (
							<motion.span
								key="light-icon"
								initial={{ opacity: 0, rotate: 35, scale: 0.7 }}
								animate={{ opacity: 1, rotate: 0, scale: 1 }}
								exit={{ opacity: 0, rotate: -35, scale: 0.7 }}
								transition={{ duration: 0.16 }}
								className="flex items-center justify-center">
								<LightModeRounded sx={{ fontSize: 14 }} />
							</motion.span>
						)}
					</AnimatePresence>
				</motion.span>
			</span>
			{!compact && (
				<span className="select-none tracking-tight text-ink-secondary group-hover:text-ink">
					{isDarkMode ? "Dark Mode" : "Light Mode"}
				</span>
			)}
		</button>
	);
}
