import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

import { motionTokens } from "../../theme/tokens";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface PageTransitionProps extends HTMLMotionProps<"div"> {
	children: ReactNode;
}

export function PageTransition({
	children,
	className,
	...props
}: PageTransitionProps) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
			className={className}
			{...props}>
			{children}
		</motion.div>
	);
}

interface StaggerListProps extends HTMLMotionProps<"div"> {
	children: ReactNode;
}

export function StaggerList({
	children,
	className,
	...props
}: StaggerListProps) {
	return (
		<motion.div
			initial="hidden"
			animate="visible"
			variants={{
				hidden: {},
				visible: {
					transition: {
						staggerChildren: 0.04,
					},
				},
			}}
			className={className}
			{...props}>
			{children}
		</motion.div>
	);
}

export function StaggerItem({
	children,
	className,
	...props
}: StaggerListProps) {
	return (
		<motion.div
			variants={{
				hidden: { opacity: 0, y: 8 },
				visible: {
					opacity: 1,
					y: 0,
					transition: { duration: 0.24, ease: EASE_OUT_EXPO },
				},
			}}
			className={className}
			{...props}>
			{children}
		</motion.div>
	);
}

interface ScalePresenceProps {
	children: ReactNode;
}

export function ScalePresence({ children }: ScalePresenceProps) {
	return (
		<AnimatePresence mode="popLayout" initial={false}>
			<motion.div
				initial={{ opacity: 0, scale: 0.96 }}
				animate={{ opacity: 1, scale: 1 }}
				exit={{ opacity: 0, scale: 0.96 }}
				transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}>
				{children}
			</motion.div>
		</AnimatePresence>
	);
}

interface ActivePillIndicatorProps {
	layoutId?: string;
	className?: string;
}

export function ActivePillIndicator({
	layoutId = "active-nav-pill",
	className = "absolute inset-0 rounded-lg bg-brand-soft border border-brand/20",
}: ActivePillIndicatorProps) {
	return (
		<motion.span
			layoutId={layoutId}
			transition={{ type: "spring", stiffness: 500, damping: 35, mass: 1 }}
			className={className}
		/>
	);
}

export function TactileBox({
	children,
	className,
	...props
}: StaggerListProps) {
	return (
		<motion.div
			whileTap={{ scale: 0.985 }}
			transition={{ duration: 0.12, ease: EASE_OUT_EXPO }}
			className={className}
			{...props}>
			{children}
		</motion.div>
	);
}

/**
 * Counts a number up once, when it first appears. Uses the counter token for its duration and does
 * nothing at all when the user asked for reduced motion, which is the one place a moving number
 * could actually get in the way.
 */
export function CountUp({ value }: { value: number }) {
	const prefersReduced = useReducedMotion();
	const [display, setDisplay] = useState(prefersReduced ? value : 0);

	useEffect(() => {
		if (prefersReduced) {
			setDisplay(value);
			return;
		}

		const duration = motionTokens.counter.durationMs;
		const startedAt = performance.now();
		let frame = 0;

		const tick = (now: number) => {
			const progress = Math.min((now - startedAt) / duration, 1);
			setDisplay(Math.round(value * progress));
			if (progress < 1) frame = requestAnimationFrame(tick);
		};

		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [prefersReduced, value]);

	return <>{display}</>;
}
