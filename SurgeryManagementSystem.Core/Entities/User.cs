using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

public class User : IAuditableEntity, ISoftDeletable
{
    public Guid Id { get; set; }

    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;

    /// <summary>
    /// Object storage URL replacing legacy bytea blob column.
    /// </summary>
    public string? AvatarUrl { get; set; }

    public int? RoleId { get; set; }
    public int? AffiliationId { get; set; }
    public int? DepartmentId { get; set; }

    public AccountStatus AccountStatus { get; set; } = AccountStatus.Pending;
    public string? RejectionReason { get; set; }

    public DateTimeOffset? LastLoginAt { get; set; }
    public int FailedLoginAttempts { get; set; }
    public DateTimeOffset? LockoutEndAt { get; set; }

    /// <summary>
    /// Incremented on password reset, role change, or global sign-out to invalidate active access tokens.
    /// </summary>
    public int TokenVersion { get; set; }

    /// <summary>
    /// Denormalized counter synchronized via trigger/service from verified surgery training credits.
    /// </summary>
    public int TotalVerifiedProcedures { get; set; }

    /// <summary>
    /// Denormalized mean rating across surgeries the user participated in or led.
    /// </summary>
    public decimal AveragePerformanceRating { get; set; }

    public bool IsDeleted { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    /// <summary>
    /// Mapped to PostgreSQL system column xmin for optimistic concurrency control.
    /// </summary>
    public uint RowVersion { get; set; }

    // Navigations
    public Role? Role { get; set; }
    public Affiliation? Affiliation { get; set; }
    public Department? Department { get; set; }

    public ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
    public ICollection<UserSecurityToken> SecurityTokens { get; set; } = new List<UserSecurityToken>();
    public ICollection<Notification> Notifications { get; set; } = new List<Notification>();
    public ICollection<UserProcedureProgress> ProcedureProgress { get; set; } = new List<UserProcedureProgress>();
    public ICollection<Surgery> LedSurgeries { get; set; } = new List<Surgery>();
    public ICollection<SurgeryTeamMember> SurgeryParticipations { get; set; } = new List<SurgeryTeamMember>();
    public ICollection<SurgeryTrainingCredit> TrainingCredits { get; set; } = new List<SurgeryTrainingCredit>();
    public ICollection<SurgeryParticipationRequest> SubmittedParticipationRequests { get; set; } = new List<SurgeryParticipationRequest>();
    public ICollection<SurgeryParticipationRequest> AssignedParticipationRequests { get; set; } = new List<SurgeryParticipationRequest>();
    public ICollection<SurgeryRating> SurgeryRatings { get; set; } = new List<SurgeryRating>();
}
