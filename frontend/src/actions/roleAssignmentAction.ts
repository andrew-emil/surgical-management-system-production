import type { ActionFunctionArgs } from "react-router";

import { assignRolePermissions } from "../services/apiRoles";

export interface RoleAssignmentActionResult {
	message?: string;
	error?: string;
}

export async function roleAssignmentAction({
	request,
	params,
}: ActionFunctionArgs): Promise<RoleAssignmentActionResult> {
	const formData = await request.formData();
	const permissions = formData.get("permissions");
	const roleId = Number(params.roleId);

	// The route is /role-assign/:roleId, so a missing or non-numeric id means the link is wrong;
	// asking the API with "NaN" in the path only produced a 404 with no explanation.
	if (!Number.isInteger(roleId) || roleId <= 0) {
		return { error: "Invalid role." };
	}

	if (typeof permissions !== "string" || !permissions) {
		return { error: "No permissions selected" };
	}

	const permissionsArray = permissions.split(",").filter(Boolean);

	return assignRolePermissions(roleId, permissionsArray);
}
