using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Consolidates legacy SQL Surgery, MongoDB SurgeryLog, and embedded PatientDetails into one ACID aggregate.
/// </summary>
public class Surgery : IAuditableEntity, ISoftDeletable
{
    public Guid Id { get; set; }

    /// <summary>
    /// Renamed from ambiguous "name".
    /// </summary>
    public string Title { get; set; } = string.Empty;

    /// <summary>
    /// Renamed from misleading "hospitalId".
    /// </summary>
    public int AffiliationId { get; set; }
    public int DepartmentId { get; set; }
    public int ProcedureTypeId { get; set; }
    public Guid LeadSurgeonId { get; set; }

    public DateTimeOffset ScheduledStartAt { get; set; }

    /// <summary>
    /// Replaces misspelled string column "esitmatedEndTime".
    /// </summary>
    public DateTimeOffset ScheduledEndAt { get; set; }

    public SurgeryStatus Status { get; set; } = SurgeryStatus.Scheduled;

    public string CptCode { get; set; } = string.Empty;
    public string IcdCode { get; set; } = string.Empty;
    public int? EstimatedBloodLossMl { get; set; }
    public string? BloodProductsUsed { get; set; }

    // Embedded Patient Details (pseudonymized)
    public string? PatientReferenceCode { get; set; }
    public decimal? PatientBmi { get; set; }
    public string[] PatientComorbidities { get; set; } = Array.Empty<string>();
    public string? PrimaryDiagnosis { get; set; }

    // Denormalized performance counters & computed column
    public int TotalSlots { get; set; }
    public int ApprovedTeamCount { get; set; }

    /// <summary>
    /// PostgreSQL stored generated column: GREATEST(total_slots - approved_team_count, 0).
    /// </summary>
    public int OpenSlotsCount { get; private set; }

    public decimal AverageRating { get; set; }
    public int RatingCount { get; set; }

    public bool IsDeleted { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    /// <summary>
    /// Mapped to PostgreSQL system column xmin for optimistic concurrency control.
    /// </summary>
    public uint RowVersion { get; set; }

    // Navigations
    public Affiliation Affiliation { get; set; } = null!;
    public Department Department { get; set; } = null!;
    public ProcedureType ProcedureType { get; set; } = null!;
    public User LeadSurgeon { get; set; } = null!;

    public SurgeryOutcome? Outcome { get; set; }
    public ICollection<SurgeryEquipmentAssignment> EquipmentAssignments { get; set; } = new List<SurgeryEquipmentAssignment>();
    public ICollection<SurgeryTeamMember> TeamMembers { get; set; } = new List<SurgeryTeamMember>();
    public ICollection<SurgeryTrainingCredit> TrainingCredits { get; set; } = new List<SurgeryTrainingCredit>();
    public ICollection<SurgeryParticipationRequest> ParticipationRequests { get; set; } = new List<SurgeryParticipationRequest>();
    public ICollection<SurgeryRating> Ratings { get; set; } = new List<SurgeryRating>();
}
