import { fetchRoles } from "../services/apiRoles";

async function roleManagementLoader() {
    const roles = await fetchRoles();
    return roles;
}

export { roleManagementLoader };
