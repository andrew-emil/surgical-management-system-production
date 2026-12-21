import { assignRolePermissions } from "../services/apiRoles";

export async function roleAssignmentAction({ request, params }) {
	const formData = await request.formData();
	const permissions = formData.get("permissions");
	const { roleId } = params;

	if (!permissions) {
		return {
			error: "No permissions selected",
		};
	}

	const permissionsArray = permissions.split(",").filter(Boolean);

	return await assignRolePermissions(roleId, permissionsArray);
}
