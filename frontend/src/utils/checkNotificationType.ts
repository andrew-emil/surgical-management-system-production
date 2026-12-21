/** Where a notification should take the user, or undefined when it has no destination. */
export function checkNotificationType(type: string | undefined): string | undefined {
	switch (type) {
		case "invite":
		case "schedule_update":
		case "auth_request":
			return "/";
		case "User Registration":
			return "/admin/pending-users";
		default:
			return undefined;
	}
}
