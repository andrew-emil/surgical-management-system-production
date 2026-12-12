namespace SurgeryManagementSystem.Core.Entities;

public class Permission
{
    public int Id { get; set; }

    /// <summary>
    /// Normalized machine code (e.g., "surgery.create", "admin.dashboard.view"), renamed from "action".
    /// </summary>
    public string Code { get; set; } = string.Empty;

    public string DisplayName { get; set; } = string.Empty;
    public string Module { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; }

    // Navigations
    public ICollection<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();
}
