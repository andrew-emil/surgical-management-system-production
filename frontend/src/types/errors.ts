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
}

export function isApiError(value: unknown): value is ApiError {
	return value instanceof ApiError;
}

/**
 * Turns anything thrown by axios into an ApiFailure without losing the backend's own message.
 * Reads the problem-details body the API sends (title/detail/traceId) and the older
 * { message } shape some endpoints still return.
 */
export function toApiFailure(error: unknown, fallbackMessage: string): ApiFailure {
	if (isApiError(error)) return error;

	if (axios.isAxiosError(error)) {
		const body = error.response?.data as
			| { message?: string; detail?: string; title?: string; traceId?: string; code?: string }
			| undefined;

		const message =
			body?.message ?? body?.detail ?? body?.title ?? error.message ?? fallbackMessage;

		return {
			message: message || fallbackMessage,
			status: error.response?.status,
			code: body?.code,
			traceId: body?.traceId,
		};
	}

	if (error instanceof Error && error.message) return { message: error.message };

	return { message: fallbackMessage };
}

/** The message a UI wants to show for any thrown value. */
export function getApiMessage(error: unknown, fallbackMessage: string): string {
	return toApiFailure(error, fallbackMessage).message;
}
