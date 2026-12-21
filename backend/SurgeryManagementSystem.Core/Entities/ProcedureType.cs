using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

public class ProcedureType : IAuditableEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public SupervisionCategory SupervisionCategory { get; set; }
    public string? StandardCptCode { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public ICollection<RoleTrainingRequirement> RoleTrainingRequirements { get; set; } = new List<RoleTrainingRequirement>();
    public ICollection<Surgery> Surgeries { get; set; } = new List<Surgery>();
    public ICollection<UserProcedureProgress> UserProgressRecords { get; set; } = new List<UserProcedureProgress>();
    public ICollection<SurgeryTrainingCredit> TrainingCredits { get; set; } = new List<SurgeryTrainingCredit>();
}
