namespace SurgeryManagementSystem.Core.Authorization;

public sealed record PermissionDefinition(string Code, string DisplayName, string Module);

public static class PermissionCodes
{
    public const string AdminDashboardView = "admin.dashboard.view";
    public const string RolesManage = "roles.manage";
    public const string DepartmentsManage = "departments.manage";

    public static readonly IReadOnlyList<PermissionDefinition> All =
    [
        new(AdminDashboardView, "Access admin dashboard", "Admin"),
        new(RolesManage, "Manage roles and permissions", "Roles"),
        new(DepartmentsManage, "Manage departments", "Departments"),
    ];
}
