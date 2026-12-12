using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Migrated from MongoDB PostSurgery collection with strict 1:0..1 shared primary key to Surgery.
/// </summary>
public class SurgeryOutcome : IAuditableEntity
{
    public Guid SurgeryId { get; set; }
    public int SurgicalTimeMinutes { get; set; }
    public SurgicalOutcome Outcome { get; set; }
    public DischargeStatus DischargeStatus { get; set; } = DischargeStatus.UnderObservation;
    public DateTimeOffset? DischargedAt { get; set; }

    /// <summary>
    /// Normalized PostgreSQL text[] array replacing comma-separated complications string.
    /// </summary>
    public string[] Complications { get; set; } = [];
    public string? ComplicationNotes { get; set; }
    public string? CaseNotes { get; set; }

    public Guid RecordedById { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public Surgery Surgery { get; set; } = null!;
    public User RecordedBy { get; set; } = null!;
}
