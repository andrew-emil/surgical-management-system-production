using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Core.Entities;

public class Role : IAuditableEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    public int? ParentRoleId { get; set; }
    public int HierarchyLevel { get; set; }
    public bool IsSystemRole { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public Role? ParentRole { get; set; }
    public ICollection<Role> ChildRoles { get; set; } = new List<Role>();
    public ICollection<User> Users { get; set; } = new List<User>();
    public ICollection<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();
    public ICollection<RoleTrainingRequirement> TrainingRequirements { get; set; } = new List<RoleTrainingRequirement>();
}
