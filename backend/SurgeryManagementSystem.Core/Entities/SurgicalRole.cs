using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Core.Entities;

public class SurgicalRole : IAuditableEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public ICollection<SurgeryTeamMember> SurgeryTeamMembers { get; set; } = new List<SurgeryTeamMember>();
    public ICollection<SurgeryParticipationRequest> ParticipationRequests { get; set; } = new List<SurgeryParticipationRequest>();
}
