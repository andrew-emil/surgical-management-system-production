using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Renamed from misleading "AuthenticationRequest" (which actually represented surgical participation requests).
/// </summary>
public class SurgeryParticipationRequest : IAuditableEntity
{
    public Guid Id { get; set; }
    public Guid SurgeryId { get; set; }
    public Guid TraineeId { get; set; }
    public Guid ConsultantId { get; set; }
    public int RequestedSurgicalRoleId { get; set; }

    public ParticipationRequestStatus Status { get; set; } = ParticipationRequestStatus.Pending;
    public string? ApplicantNotes { get; set; }
    public string? RejectionReason { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public Surgery Surgery { get; set; } = null!;
    public User Trainee { get; set; } = null!;
    public User Consultant { get; set; } = null!;
    public SurgicalRole RequestedSurgicalRole { get; set; } = null!;
}
