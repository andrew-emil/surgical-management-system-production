import { fetchMe, refresh, type AuthUser } from "./auth";
import { setAccessToken } from "./tokenStore";

/**
 * One session bootstrap for the whole app.
 *
 * The access token lives in memory only, so a cold load has to trade the HttpOnly refresh cookie
 * for a token before any authenticated request can succeed. Route loaders run before the shell
 * renders, so a loader that asked for its data first answered 401 and the browser logged it - the
 * error the Lighthouse best-practices audit caught on three routes.
 *
 * Loaders and the auth provider now share this one promise: whoever asks first performs the
 * bootstrap, everyone else waits on it, and nobody sends an unauthenticated request.
 */
export type SessionResult = { user: AuthUser } | null;

let inFlight: Promise<SessionResult> | null = null;
let settled: SessionResult | undefined;

async function bootstrap(): Promise<SessionResult> {
	const token = await refresh();
	if (!token) return null;

	try {
		return { user: await fetchMe() };
	} catch {
		setAccessToken(null);
		return null;
	}
}

/** The session, bootstrapped once. A signed-out visitor resolves to null. */
export function ensureSession(): Promise<SessionResult> {
	if (settled !== undefined) return Promise.resolve(settled);

	if (!inFlight) {
		inFlight = bootstrap().then((result) => {
			settled = result;
			inFlight = null;
			return result;
		});
	}

	return inFlight;
}

/** Called when the app learns the session itself: a fresh sign-in, or a sign-out. */
export function setSession(user: AuthUser | null): void {
	settled = user ? { user } : null;
	inFlight = null;
}

/** After a sign-out the next load must bootstrap again rather than trust the cached answer. */
export function resetSession(): void {
	settled = undefined;
	inFlight = null;
}
