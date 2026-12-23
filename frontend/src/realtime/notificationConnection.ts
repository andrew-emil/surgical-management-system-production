import { getAccessToken } from "../api/tokenStore";
import type { NotificationItem } from "../types/notifications";

/**
 * The notification stream: server-sent events, not a websocket. Nothing travels back up this
 * connection, so a two-way socket was dead weight; EventSource reconnects on its own and the
 * payload is the same JSON the notifications endpoint returns.
 *
 * EventSource cannot set an Authorization header, so the access token travels in the query string
 * and the API picks it out for this path only. The token is read again on every reconnect, so a
 * refreshed access token is used without rebuilding anything.
 */
export const STREAM_URL =
	import.meta.env.VITE_NOTIFICATIONS_STREAM_URL ?? "/api/notifications/stream";

const RECEIVE_EVENT = "notification";

type NotificationListener = (notification: NotificationItem) => void;
const listeners = new Set<NotificationListener>();

let source: EventSource | null = null;
let stopped = true;
let attempt = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

function close(): void {
	if (retryTimer) {
		clearTimeout(retryTimer);
		retryTimer = null;
	}
	source?.close();
	source = null;
}

function open(): void {
	const token = getAccessToken();
	if (!token || stopped) return;

	close();
	const stream = new EventSource(`${STREAM_URL}?access_token=${encodeURIComponent(token)}`);

	stream.addEventListener(RECEIVE_EVENT, (event) => {
		attempt = 0;
		try {
			const notification = JSON.parse((event as MessageEvent<string>).data) as NotificationItem;
			for (const listener of listeners) listener(notification);
		} catch {
			// A malformed frame is dropped rather than breaking the stream.
		}
	});

	stream.onopen = () => {
		attempt = 0;
	};

	stream.onerror = () => {
		// EventSource retries by itself, but it would keep sending the token it connected with.
		// Closing and re-opening re-reads the token from memory, which is what a refresh needs.
		stream.close();
		if (source === stream) source = null;
		if (stopped) return;

		const delay = Math.min(30_000, 1_000 * 2 ** attempt);
		attempt += 1;
		retryTimer = setTimeout(open, delay);
	};

	source = stream;
}

/** Subscribes to notifications pushed by the API. Returns the unsubscribe function. */
export function onNotificationReceived(listener: NotificationListener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function startNotifications(): void {
	stopped = false;
	attempt = 0;
	open();
}

export function stopNotifications(): void {
	stopped = true;
	close();
}
