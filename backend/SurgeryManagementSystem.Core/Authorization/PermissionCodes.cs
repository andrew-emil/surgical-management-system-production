namespace SurgeryManagementSystem.Core.Authorization;

public sealed record PermissionDefinition(string Code, string DisplayName, string Module);

public static class PermissionCodes
{
    public const string AdminDashboardView = "admin.dashboard.view";
    public const string RolesManage = "roles.manage";
    public const string DepartmentsManage = "departments.manage";
    public const string EquipmentsManage = "equipments.manage";
    public const string NotificationsManage = "notifications.manage";
    public const string UsersApprove = "users.approve";
    public const string UsersManage = "users.manage";
    public const string AuditView = "audit.view";
    public const string ProcedureTypesManage = "proceduretypes.manage";
    public const string SurgicalRolesManage = "surgicalroles.manage";
    public const string AffiliationsManage = "affiliations.manage";
    public const string SurgeriesView = "surgeries.view";
    public const string SurgeriesManage = "surgeries.manage";
    public const string SurgeriesRequestsReview = "surgeries.requests.review";

    public static readonly IReadOnlyList<PermissionDefinition> All =
    [
        new(AdminDashboardView, "Access admin dashboard", "Admin"),
        new(RolesManage, "Manage roles and permissions", "Roles"),
        new(DepartmentsManage, "Manage departments", "Departments"),
        new(EquipmentsManage, "Manage surgical equipments", "Equipments"),
        new(NotificationsManage, "Send and manage notifications", "Notifications"),
        new(UsersApprove, "Approve or reject newly registered accounts", "Users"),
        new(UsersManage, "List user accounts and change their roles", "Users"),
        new(AuditView, "Read the audit trail", "Audit"),
        new(ProcedureTypesManage, "Create, update and delete procedure types", "Procedure types"),
        new(SurgicalRolesManage, "Create, update and delete surgical roles", "Surgical roles"),
        new(AffiliationsManage, "Create, update and delete affiliations", "Affiliations"),
        new(SurgeriesView, "See every surgery, not only the ones you lead or are on", "Surgeries"),
        new(SurgeriesManage, "Create, update and delete any surgery", "Surgeries"),
        new(SurgeriesRequestsReview, "Decide participation requests for a surgery you lead", "Surgeries"),
    ];
}
