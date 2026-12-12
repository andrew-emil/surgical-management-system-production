namespace SurgeryManagementSystem.Core.Entities;

public class RolePermission
{
    public int RoleId { get; set; }
    public int PermissionId { get; set; }
    public DateTimeOffset GrantedAt { get; set; }

    // Navigations
    public Role Role { get; set; } = null!;
    public Permission Permission { get; set; } = null!;
}
