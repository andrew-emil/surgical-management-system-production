namespace SurgeryManagementSystem.Shared.DTOs.Audit;

/// <summary>
/// One audit row as the admin screen reads it. The actor is a snapshot taken at write time, so it
/// still names who did it after the account is renamed or removed.
/// </summary>
public record AuditEntryDto(
    long Id,
    DateTimeOffset CreatedAt,
    string? ActorEmail,
    string? ActorRole,
    string Action,
    string EntityName,
    string? EntityId,
    string? IpAddress,
    string? UserAgent
);
