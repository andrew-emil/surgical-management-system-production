import type { User } from "../types/api";

/**
 * Convenience only: hides UI the user cannot use. Every check is enforced by the API.
 */
export const authorizedUser = (
	user: Pick<User, "role" | "permissions"> | null | undefined,
	roles?: string[],
	permission?: string
): boolean => {
	if (!user) return false;
	if (!roles && !permission) return false;

	let roleValid = false;
	let permissionValid = false;

	if (roles && roles.length > 0) {
		roleValid = roles.includes(user.role?.name ?? "");
	}

	if (permission) {
		permissionValid = (user.permissions ?? []).includes(permission);
	}

	return roleValid || permissionValid;
};
