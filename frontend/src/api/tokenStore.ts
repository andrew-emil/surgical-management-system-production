/**
 * The access token lives here and nowhere else: a module variable, never localStorage, never a
 * cookie, never the URL. A hard refresh loses it on purpose; the HttpOnly refresh cookie is what
 * brings the session back (see AuthProvider).
 */
let accessToken: string | null = null;

type TokenListener = (token: string | null) => void;
const listeners = new Set<TokenListener>();

export function getAccessToken(): string | null {
	return accessToken;
}

export function setAccessToken(token: string | null): void {
	if (accessToken === token) return;
	accessToken = token;
	for (const listener of listeners) listener(token);
}

export function subscribeToAccessToken(listener: TokenListener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
