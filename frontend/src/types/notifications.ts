/** A notification as the UI renders it. */
export interface NotificationItem {
	id: string;
	title?: string;
	message?: string;
	type?: string;
	read?: boolean;
	datetime?: string;
	[key: string]: unknown;
}
