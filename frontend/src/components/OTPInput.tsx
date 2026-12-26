import { useEffect, useId, useRef, useState } from "react";
import { Box, Button, Typography, useTheme } from "@mui/material";
import ContentPasteIcon from "@mui/icons-material/ContentPaste";
import CheckCircleOutlineRounded from "@mui/icons-material/CheckCircleOutlineRounded";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { clinicalPalette, radii, type ThemeMode } from "../theme/tokens";

export type OtpStatus = "idle" | "error" | "success";

interface OTPInputProps {
	value: string;
	onChange: (next: string) => void;
	/** Called once per complete code, however it was entered: typed, pasted, or filled by the button. */
	onComplete?: (code: string) => void;
	length?: number;
	status?: OtpStatus;
	errorMessage?: string | null;
	disabled?: boolean;
	autoFocus?: boolean;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/**
 * The verification code as one field, drawn as six boxes.
 *
 * One real input sits over the six cells, so assistive technology sees a single labelled control, the
 * caret and selection behave normally, and a keyboard paste into the field just works. The cells are
 * decoration and are hidden from the accessibility tree; the group carries the state, so a wrong code
 * colours the whole row rather than one box.
 */
export default function OTPInput({
	value,
	onChange,
	onComplete,
	length = 6,
	status = "idle",
	errorMessage = null,
	disabled = false,
	autoFocus = false,
}: OTPInputProps) {
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];
	const prefersReduced = useReducedMotion();

	const inputRef = useRef<HTMLInputElement | null>(null);
	// Which code has already been handed to onComplete. A double paste, a fast typist or a re-render
	// must not send a second verification for the same six digits.
	const submittedFor = useRef<string | null>(null);
	const prevStatus = useRef<OtpStatus>(status);
	const [isFocused, setIsFocused] = useState(false);
	const [shakeKey, setShakeKey] = useState(0);
	const [clipboardMessage, setClipboardMessage] = useState<string | null>(null);
	const groupId = useId();
	const errorId = `${groupId}-error`;
	const clipboardId = `${groupId}-clipboard`;

	useEffect(() => {
		if (autoFocus) inputRef.current?.focus();
	}, [autoFocus]);

	// A refused code puts the caret back at the first box and triggers a single subtle shake.
	useEffect(() => {
		if (status === "error" && prevStatus.current !== "error") {
			setShakeKey((k) => k + 1);
			inputRef.current?.focus();
		}
		prevStatus.current = status;
	}, [status]);

	const submitIfComplete = (code: string) => {
		if (code.length !== length || !onComplete) return;
		if (submittedFor.current === code) return;

		submittedFor.current = code;
		onComplete(code);
	};

	const applyCode = (digits: string) => {
		if (digits !== submittedFor.current) submittedFor.current = null;
		onChange(digits);
		submitIfComplete(digits);
	};

	const handleChange = (raw: string) => {
		setClipboardMessage(null);
		applyCode(raw.replace(/\D/g, "").slice(0, length));
	};

	const handlePasteButton = async () => {
		try {
			const text = await navigator.clipboard.readText();
			const digits = text.replace(/\D/g, "");

			if (digits.length !== length) {
				setClipboardMessage(
					`That clipboard does not hold a ${length}-digit code. Type it instead.`
				);
				inputRef.current?.focus();
				return;
			}

			setClipboardMessage(null);
			applyCode(digits);
			inputRef.current?.focus();
		} catch {
			// Permission denied, an insecure context, or no clipboard API at all.
			setClipboardMessage(
				"The browser would not let the page read the clipboard. Type the code instead."
			);
			inputRef.current?.focus();
		}
	};

	const stateColour =
		status === "error"
			? tokens.danger
			: status === "success"
				? tokens.success
				: tokens.borderStrong;

	const focusRingColor =
		status === "error"
			? "var(--status-danger-soft)"
			: status === "success"
				? "var(--status-success-soft)"
				: "var(--ring-focus)";

	const activeIndex = Math.min(value.length, length - 1);

	const feedbackMessage = errorMessage || clipboardMessage;
	const feedbackId = errorMessage ? errorId : clipboardMessage ? clipboardId : undefined;

	return (
		<Box sx={{ width: "100%" }}>
			<motion.div
				key={shakeKey}
				initial={false}
				animate={
					shakeKey > 0 && status === "error" && !prefersReduced
						? { x: [0, -6, 6, -4, 4, 0] }
						: { x: 0 }
				}
				transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}>
				<Box
					role="group"
					aria-label="Six-digit verification code"
					aria-describedby={[errorMessage ? errorId : null, clipboardMessage ? clipboardId : null]
						.filter(Boolean)
						.join(" ") || undefined}
					sx={{
						position: "relative",
						display: "grid",
						gridTemplateColumns: `repeat(${length}, 1fr)`,
						gap: 0,
						borderRadius: `${radii.md}px`,
						overflow: "hidden",
						// One border for the whole group, at 4.76:1 against the light card and 3.65:1
						// against the dark one, where WCAG asks 3:1 of a component boundary.
						border: "2px solid",
						borderColor: stateColour,
						backgroundColor: tokens.surface,
						opacity: disabled ? 0.65 : 1,
						transition: "border-color 150ms ease-out, box-shadow 150ms ease-out, opacity 150ms ease-out",
						"&:focus-within": {
							// Visibly stronger than the resting boundary in both themes, plus a soft 3px halo.
							borderColor:
								status === "error"
									? tokens.danger
									: status === "success"
										? tokens.success
										: tokens.primary,
							boxShadow: `0 0 0 3px ${focusRingColor}`,
						},
					}}>
					{Array.from({ length }).map((_, index) => {
						const digit = value[index];
						const isActive = isFocused && !disabled && index === activeIndex && status !== "success";
						return (
							<Box
								key={index}
								aria-hidden="true"
								sx={{
									position: "relative",
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									height: 58,
									fontFamily:
										'"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
									fontVariantNumeric: "tabular-nums",
									fontSize: "1.5rem",
									fontWeight: 600,
									color: digit ? tokens.textPrimary : tokens.textSecondary,
									backgroundColor: isActive ? tokens.primaryWash : "transparent",
									borderRight: index === length - 1 ? "none" : "1px solid",
									borderColor: tokens.borderSubtle,
									transition: "background-color 140ms ease-out",
								}}>
								<AnimatePresence mode="popLayout" initial={false}>
									{digit ? (
										<motion.span
											key={`${index}-${digit}`}
											initial={prefersReduced ? false : { opacity: 0, y: 4, scale: 0.85 }}
											animate={{ opacity: 1, y: 0, scale: 1 }}
											exit={prefersReduced ? undefined : { opacity: 0, scale: 0.85 }}
											transition={{ duration: prefersReduced ? 0 : 0.14, ease: EASE_OUT_EXPO }}
											style={{ display: "inline-block" }}>
											{digit}
										</motion.span>
									) : isActive ? (
										<Box
											component="span"
											sx={{
												width: 2,
												height: 24,
												borderRadius: `${radii.pill}px`,
												backgroundColor: tokens.primary,
												animation: prefersReduced ? "none" : "caret-blink 1s steps(1, end) infinite",
											}}
										/>
									) : null}
								</AnimatePresence>
							</Box>
						);
					})}

					<input
						ref={inputRef}
						value={value}
						onChange={(event) => handleChange(event.target.value)}
						onFocus={() => setIsFocused(true)}
						onBlur={() => setIsFocused(false)}
						disabled={disabled}
						inputMode="numeric"
						autoComplete="one-time-code"
						aria-label={`${length}-digit verification code`}
						aria-invalid={status === "error"}
						style={{
							position: "absolute",
							inset: 0,
							width: "100%",
							height: "100%",
							opacity: 0,
							cursor: disabled ? "not-allowed" : "text",
						}}
					/>
				</Box>
			</motion.div>

			<Box
				sx={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					gap: 1,
					mt: 1,
				}}>
				<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
					<Button
						type="button"
						size="small"
						variant="text"
						startIcon={<ContentPasteIcon fontSize="small" />}
						onClick={handlePasteButton}
						disabled={disabled}
						sx={{ minHeight: 44, px: 1.5 }}>
						Paste code
					</Button>
					<Typography variant="caption" color="text.secondary">
						or type the six digits
					</Typography>
				</Box>

				<AnimatePresence initial={false}>
					{status === "success" && (
						<motion.div
							key="verified-badge"
							initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
							animate={{ opacity: 1, scale: 1 }}
							exit={prefersReduced ? undefined : { opacity: 0, scale: 0.9 }}
							transition={{ duration: prefersReduced ? 0 : 0.16, ease: EASE_OUT_EXPO }}
							style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
							<CheckCircleOutlineRounded sx={{ fontSize: 16, color: tokens.success }} />
							<Typography
								variant="caption"
								sx={{ fontWeight: 600, color: tokens.success }}>
								Verified
							</Typography>
						</motion.div>
					)}
				</AnimatePresence>
			</Box>

			<AnimatePresence mode="wait" initial={false}>
				{feedbackMessage && (
					<motion.div
						key={feedbackId}
						initial={prefersReduced ? false : { opacity: 0, y: -4 }}
						animate={{ opacity: 1, y: 0 }}
						exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
						transition={{ duration: prefersReduced ? 0 : 0.15, ease: EASE_OUT_EXPO }}>
						<Typography
							id={feedbackId}
							variant="body2"
							color={errorMessage ? "error" : "text.secondary"}
							sx={{ mt: 1 }}>
							{feedbackMessage}
						</Typography>
					</motion.div>
				)}
			</AnimatePresence>
		</Box>
	);
}
