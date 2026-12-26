import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

import { motionTokens } from "../../theme/tokens";

/** Every duration below is read from the token file: a millisecond literal here would be a second
 * place to change the motion set, which is what section 12 forbids. */
const sec = (ms: number) => ms / 1000;

const EASE_OUT_EXPO: [number, number, number, number] = [
	motionTokens.route.easing[0],
	motionTokens.route.easing[1],
	motionTokens.route.easing[2],
	motionTokens.route.easing[3],
];

interface PageTransitionProps extends HTMLMotionProps<"div"> {
	children: ReactNode;
}

/** Route change: fade plus an 8px rise, once per navigation. */
export function PageTransition({
	children,
	className,
	...props
}: PageTransitionProps) {
	const prefersReduced = useReducedMotion();

	return (
		<motion.div
			initial={prefersReduced ? false : { opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{
				duration: prefersReduced ? 0 : sec(motionTokens.route.durationMs),
				ease: EASE_OUT_EXPO,
			}}
			className={className}
			{...props}>
			{children}
		</motion.div>
	);
}

interface StaggerListProps extends HTMLMotionProps<"div"> {
	children: ReactNode;
}

/** A list that has just loaded: each child follows the one before by the stagger step. */
export function StaggerList({
	children,
	className,
	...props
}: StaggerListProps) {
	const prefersReduced = useReducedMotion();

	return (
		<motion.div
			initial={prefersReduced ? false : "hidden"}
			animate="visible"
			variants={{
				hidden: {},
				visible: {
					transition: {
						staggerChildren: prefersReduced ? 0 : sec(motionTokens.stagger.stepMs),
					},
				},
			}}
			className={className}
			{...props}>
			{children}
		</motion.div>
	);
}

interface StaggerItemProps extends StaggerListProps {
	/** Position in the list. Past motionTokens.stagger.maxItems the item appears with the rest,
	 * because a long list that animates every row delays the reader instead of helping. */
	index?: number;
}

export function StaggerItem({
	children,
	className,
	index,
	...props
}: StaggerItemProps) {
	const prefersReduced = useReducedMotion();
	const instant =
		prefersReduced ||
		(index !== undefined && index >= motionTokens.stagger.maxItems);

	return (
		<motion.div
			variants={
				instant
					? {
							hidden: { opacity: 1, y: 0 },
							visible: { opacity: 1, y: 0, transition: { duration: 0 } },
						}
					: {
							hidden: { opacity: 0, y: 8 },
							visible: {
								opacity: 1,
								y: 0,
								transition: {
									duration: sec(motionTokens.stagger.itemMs),
									ease: EASE_OUT_EXPO,
								},
							},
						}
			}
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
