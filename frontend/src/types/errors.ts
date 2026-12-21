import axios from "axios";

/** What a caller can rely on when an API call fails. */
export interface ApiFailure {
	message: string;
	status?: number;
	code?: string;
	traceId?: string;
	fieldErrors?: Record<string, string>;
}

/**
 * One error type for everything the API layer throws, so callers never have to guess whether they
 * got an Axios error, a string or undefined.
 */
export class ApiError extends Error implements ApiFailure {
	readonly status?: number;
	readonly code?: string;
	readonly traceId?: string;
	readonly fieldErrors?: Record<string, string>;

	constructor(failure: ApiFailure) {
		super(failure.message);
		this.name = "ApiError";
		this.status = failure.status;
		this.code = failure.code;
		this.traceId = failure.traceId;
		this.fieldErrors = failure.fieldErrors;
	}

	/** The first message for one field, for MUI's helperText. */
	fieldError(field: string): string | undefined {
		return this.fieldErrors?.[field];
	}
}

export function isApiError(value: unknown): value is ApiError {
	return value instanceof ApiError;
}

interface ProblemBody {
	message?: string;
	detail?: string;
	title?: string;
	traceId?: string;
	code?: string;
	errors?: Record<string, string[] | string>;
}

/** Flattens ASP.NET's validation problem body into one message per field. */
function toFieldErrors(
	errors: ProblemBody["errors"]
): Record<string, string> | undefined {
	if (!errors || typeof errors !== "object") return undefined;

	const fieldErrors: Record<string, string> = {};
	for (const [field, value] of Object.entries(errors)) {
		const message = Array.isArray(value) ? value[0] : value;
		if (typeof message === "string" && message) {
			// ASP.NET prefixes body-bound validation keys with "$." and PascalCase.
			const key = field
				.replace(/^\$\./, "")
				.replace(/^[A-Z]/, (character) => character.toLowerCase());
			fieldErrors[key] = message;
		}
	}

	return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

/**
 * Turns anything thrown by axios into an ApiFailure without losing the backend's own message.
 * Reads the problem-details body the API sends (title/detail/traceId) and the older
 * { message } shape some endpoints still return.
 */
export function toApiFailure(error: unknown, fallbackMessage: string): ApiFailure {
	if (isApiError(error)) return error;

	if (axios.isAxiosError(error)) {
		const body = error.response?.data as ProblemBody | string | undefined;
		const problem: ProblemBody =
			typeof body === "string" ? { message: body } : (body ?? {});

		const message =
			problem.message ??
			problem.detail ??
			problem.title ??
			error.message ??
			fallbackMessage;

		return {
			message: message || fallbackMessage,
			status: error.response?.status,
			code: problem.code,
			traceId: problem.traceId,
			fieldErrors: toFieldErrors(problem.errors),
		};
	}

	if (error instanceof Error && error.message) return { message: error.message };

	return { message: fallbackMessage };
}

/** The message a UI wants to show for any thrown value. */
export function getApiMessage(error: unknown, fallbackMessage: string): string {
	return toApiFailure(error, fallbackMessage).message;
}
