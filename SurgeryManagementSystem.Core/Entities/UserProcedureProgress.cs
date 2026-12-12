using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Denormalized per-user, per-procedure progress counter maintained from SurgeryTrainingCredit.
/// </summary>
public class UserProcedureProgress : IAuditableEntity
{
    public long Id { get; set; }
    public Guid UserId { get; set; }
    public int ProcedureTypeId { get; set; }
    public int CompletedCount { get; set; }
    public DateTimeOffset? LastCompletedAt { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public User User { get; set; } = null!;
    public ProcedureType ProcedureType { get; set; } = null!;
}
