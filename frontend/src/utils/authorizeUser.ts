import type { User } from "../types/api";

/**
 * Convenience only: hides UI the user cannot use. Every check is enforced by the API.
 *
 * Fixed while typing: the role was read from a field the token does not carry (userRole), and the
 * permission test was `permissions.length >= 0`, which is true even with no permissions.
 */
export const authorizedUser = (
	user: Pick<User, "role" | "permissions"> | null | undefined,
	roles?: string[],
	permission?: string
): boolean => {
	if (!user) return false;
	if (!roles?.length && !permission) return false;

	const roleName = user.role?.name ?? "";
	const roleValid = roles ? roles.includes(roleName) : false;
	const permissionValid = permission
		? (user.permissions ?? []).includes(permission)
		: false;

	return roleValid || permissionValid;
};
