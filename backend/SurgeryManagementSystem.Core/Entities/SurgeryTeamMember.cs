using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Normalized relational table replacing MongoDB SurgeryLog.doctorsTeam[] embedded array.
/// </summary>
public class SurgeryTeamMember
{
    public Guid Id { get; set; }
    public Guid SurgeryId { get; set; }
    public Guid DoctorId { get; set; }
    public int SurgicalRoleId { get; set; }

    public ParticipationStatus ParticipationStatus { get; set; } = ParticipationStatus.PendingApproval;
    public string? Notes { get; set; }
    public DateTimeOffset JoinedAt { get; set; }

    // Navigations
    public Surgery Surgery { get; set; } = null!;
    public User Doctor { get; set; } = null!;
    public SurgicalRole SurgicalRole { get; set; } = null!;
}
