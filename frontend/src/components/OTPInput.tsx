import { useEffect, useId, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import ContentPasteIcon from "@mui/icons-material/ContentPaste";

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
	const inputRef = useRef<HTMLInputElement | null>(null);
	// Which code has already been handed to onComplete. A double paste, a fast typist or a re-render
	// must not send a second verification for the same six digits.
	const submittedFor = useRef<string | null>(null);
	const [clipboardMessage, setClipboardMessage] = useState<string | null>(null);
	const groupId = useId();
	const errorId = `${groupId}-error`;
	const clipboardId = `${groupId}-clipboard`;

	useEffect(() => {
		if (autoFocus) inputRef.current?.focus();
	}, [autoFocus]);

	// A refused code puts the caret back at the first box, so one digit can be corrected.
	useEffect(() => {
		if (status === "error") inputRef.current?.focus();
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
			? "error.main"
			: status === "success"
				? "success.main"
				: "borderStrong";

	return (
		<Box sx={{ width: "100%" }}>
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
					borderRadius: 2,
					overflow: "hidden",
					// One border for the whole group, at 4.76:1 against the light card and 3.65:1
					// against the dark one, where WCAG asks 3:1 of a component boundary.
					border: "2px solid",
					borderColor: stateColour,
					backgroundColor: "background.paper",
					transition: "border-color 150ms ease-out, box-shadow 150ms ease-out",
					"&:focus-within": {
						// Visibly stronger than the resting boundary in both themes: the primary at
						// 6.29:1 (light) and 5.14:1 (dark), plus a 3px ring outside the border.
						borderColor: "primary.main",
						boxShadow: "0 0 0 3px",
						boxShadowColor: "primary.main",
					},
				}}>
				{Array.from({ length }).map((_, index) => (
					<Box
						key={index}
						aria-hidden="true"
						sx={{
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							height: 56,
							fontSize: "1.5rem",
							fontWeight: 600,
							color: value[index] ? "text.primary" : "text.secondary",
							borderRight: index === length - 1 ? "none" : "1px solid",
							borderColor: "divider",
						}}>
						{value[index] ?? ""}
					</Box>
				))}

				<input
					ref={inputRef}
					value={value}
					onChange={(event) => handleChange(event.target.value)}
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
						cursor: "text",
					}}
				/>
			</Box>

			<Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
				<Button
					type="button"
					size="small"
					variant="text"
					startIcon={<ContentPasteIcon />}
					onClick={handlePasteButton}
					disabled={disabled}
					sx={{ minHeight: 44, px: 1.5 }}>
					Paste code
				</Button>
				<Typography variant="caption" color="text.secondary">
					or type the six digits
				</Typography>
			</Box>

			{errorMessage && (
				<Typography id={errorId} variant="body2" color="error" sx={{ mt: 1 }}>
					{errorMessage}
				</Typography>
			)}

			{clipboardMessage && (
				<Typography id={clipboardId} variant="body2" color="text.secondary" sx={{ mt: 1 }}>
					{clipboardMessage}
				</Typography>
			)}
		</Box>
	);
}
