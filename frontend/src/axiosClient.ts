import axios, { type InternalAxiosRequestConfig } from "axios";
import { ApiError, toApiFailure } from "./types/errors";
import {
	getAccessToken,
	hasSessionMarker,
	setAccessToken,
} from "./api/tokenStore";

declare module "axios" {
	export interface AxiosRequestConfig {
		/** Do not try to refresh the session on a 401 (login, verify, refresh, reset, ...). */
		skipAuthRefresh?: boolean;
		/** Do not report the session as expired on a 401 (used by the bootstrap refresh). */
		skipSessionExpired?: boolean;
		/** Set by the interceptor so a retried request can never loop. */
		retriedAfterRefresh?: boolean;
	}
}

/**
 * Base URL comes from the environment: "/api" in the container (nginx proxies it) and in the Vite
 * dev server (proxied too), so no code has to know the API host.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

const axiosClient = axios.create({
	baseURL: API_BASE_URL,
	headers: { "Content-Type": "application/json" },
	// The refresh token is an HttpOnly cookie, so requests must carry credentials.
	withCredentials: true,
});

/**
 * A second, interceptor-free client for the refresh call itself. Refreshing through the main
 * client would run the 401 handler that calls refresh, which is how a refresh loop starts.
 */
const refreshClient = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
});

const FALLBACK_MESSAGE = "Something went wrong";

type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

/** Called when a request failed with 401 and the refresh did not bring the session back. */
export function onSessionExpired(listener: SessionExpiredListener): () => void {
	sessionExpiredListeners.add(listener);
	return () => {
		sessionExpiredListeners.delete(listener);
	};
}

function reportSessionExpired(): void {
	for (const listener of sessionExpiredListeners) listener();
}

let refreshInFlight: Promise<string | null> | null = null;

/**
 * One refresh at a time, shared by every caller. Two concurrent refreshes would send the same
 * cookie twice; the server rotates on the first one and the second looks like a reused token,
 * which revokes the whole token family and signs the user out.
 */
export function refreshSession(): Promise<string | null> {
	// No marker cookie means nobody has signed in from this browser: asking anyway would just be
	// a guaranteed 401 on every cold load.
	if (!hasSessionMarker()) {
		setAccessToken(null);
		return Promise.resolve(null);
	}

	if (!refreshInFlight) {
		refreshInFlight = refreshClient
			.post<string>("/auth/refresh")
			.then(({ data }) => {
				setAccessToken(data);
				return data;
			})
			.catch(() => {
				setAccessToken(null);
				return null;
			})
			.finally(() => {
				refreshInFlight = null;
			});
	}

	return refreshInFlight;
}

axiosClient.interceptors.request.use((config) => {
	const token = getAccessToken();
	if (token && !config.skipAuthRefresh) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

axiosClient.interceptors.response.use(
	(response) => response,
	async (error: unknown) => {
		if (!axios.isAxiosError(error)) {
			return Promise.reject(new ApiError(toApiFailure(error, FALLBACK_MESSAGE)));
		}

		const config = error.config as InternalAxiosRequestConfig | undefined;
		const status = error.response?.status;

		// One refresh-and-retry per request. Every caller still gets one typed rejection when the
		// retry fails, so no page has to know that a refresh happened.
		if (status === 401 && config && !config.skipAuthRefresh && !config.retriedAfterRefresh) {
			config.retriedAfterRefresh = true;
			const token = await refreshSession();

			if (token) {
				config.headers.Authorization = `Bearer ${token}`;
				return axiosClient.request(config);
			}

			if (!config.skipSessionExpired) reportSessionExpired();
		}

		return Promise.reject(new ApiError(toApiFailure(error, FALLBACK_MESSAGE)));
	}
);

export default axiosClient;
