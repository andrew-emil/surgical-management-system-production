using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Renamed from misspelled "Requirments.ts" / "Requirement".
/// </summary>
public class RoleTrainingRequirement : IAuditableEntity
{
    public int Id { get; set; }
    public int RoleId { get; set; }
    public int ProcedureTypeId { get; set; }
    public int? MinimumSurgicalRoleId { get; set; }
    public int RequiredCount { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public Role Role { get; set; } = null!;
    public ProcedureType ProcedureType { get; set; } = null!;
    public SurgicalRole? MinimumSurgicalRole { get; set; }
}
