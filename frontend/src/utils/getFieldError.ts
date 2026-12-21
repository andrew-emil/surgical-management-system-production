export interface ActionData {
	error?: unknown;
	[key: string]: unknown;
}

/**
 * Extracts the message for one field from whatever shape an action returned: a string, a map of
 * field to message, or an array of such maps.
 */
export function getFieldError(
	actionData: ActionData | undefined | null,
	field: string
): string | undefined {
	const error = actionData?.error;
	if (!error) return undefined;

	if (typeof error === "string") return field === "general" ? error : undefined;

	if (Array.isArray(error)) {
		for (const entry of error) {
			if (entry && typeof entry === "object" && field in entry) {
				const value = (entry as Record<string, unknown>)[field];
				if (typeof value === "string") return value;
			}
		}
		return undefined;
	}

	if (typeof error === "object") {
		const value = (error as Record<string, unknown>)[field];
		return typeof value === "string" ? value : undefined;
	}

	return undefined;
}
