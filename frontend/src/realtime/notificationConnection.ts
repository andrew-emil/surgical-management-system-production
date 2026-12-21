import {
	HubConnectionBuilder,
	HubConnectionState,
	LogLevel,
	type HubConnection,
} from "@microsoft/signalr";
import { getAccessToken } from "../api/tokenStore";
import type { NotificationItem } from "../types/notifications";

/**
 * The hub the API exposes at /hubs/notifications. Same origin as the API, so the nginx (or Vite)
 * proxy carries the WebSocket and no host has to be hardcoded.
 */
export const HUB_URL = import.meta.env.VITE_HUB_URL ?? "/hubs/notifications";

const RECEIVE_EVENT = "ReceiveNotification";

type NotificationListener = (notification: NotificationItem) => void;
const listeners = new Set<NotificationListener>();

let connection: HubConnection | null = null;

/**
 * One connection for the whole app. The token is read from memory on every (re)connect, so a
 * refreshed access token is used without rebuilding the connection.
 */
export function getNotificationConnection(): HubConnection {
	if (connection) return connection;

	connection = new HubConnectionBuilder()
		.withUrl(HUB_URL, { accessTokenFactory: () => getAccessToken() ?? "" })
		.withAutomaticReconnect()
		.configureLogging(LogLevel.Warning)
		.build();

	connection.on(RECEIVE_EVENT, (notification: NotificationItem) => {
		for (const listener of listeners) listener(notification);
	});

	return connection;
}

/** Subscribes to notifications pushed by the API. Returns the unsubscribe function. */
export function onNotificationReceived(listener: NotificationListener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export async function startNotifications(): Promise<void> {
	const hub = getNotificationConnection();
	if (hub.state !== HubConnectionState.Disconnected) return;

	try {
		await hub.start();
	} catch {
		// Automatic reconnect keeps trying; a missing hub must never break the page.
	}
}

export async function stopNotifications(): Promise<void> {
	if (!connection) return;
	const hub = connection;
	connection = null;
	try {
		await hub.stop();
	} catch {
		// Already stopped.
	}
}
