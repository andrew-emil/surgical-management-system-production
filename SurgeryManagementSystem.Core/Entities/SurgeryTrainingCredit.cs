namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Normalized relational table replacing MongoDB SurgeryLog.trainingCredits[] embedded array.
/// Includes denormalized ProcedureTypeId for single-table progress aggregation without joining surgeries.
/// </summary>
public class SurgeryTrainingCredit
{
    public Guid Id { get; set; }
    public Guid SurgeryId { get; set; }
    public Guid TraineeId { get; set; }

    /// <summary>
    /// Denormalized from Surgery.ProcedureTypeId to index and aggregate trainee credits directly.
    /// </summary>
    public int ProcedureTypeId { get; set; }
    public int AcademicRoleId { get; set; }
    public int SurgicalRoleId { get; set; }

    public bool IsVerified { get; set; }
    public Guid? VerifiedById { get; set; }
    public DateTimeOffset? VerifiedAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
    public string? RevocationReason { get; set; }

    public DateTimeOffset CreatedAt { get; set; }

    // Navigations
    public Surgery Surgery { get; set; } = null!;
    public User Trainee { get; set; } = null!;
    public ProcedureType ProcedureType { get; set; } = null!;
    public Role AcademicRole { get; set; } = null!;
    public SurgicalRole SurgicalRole { get; set; } = null!;
    public User? VerifiedBy { get; set; }
}
