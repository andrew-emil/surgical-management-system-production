using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Audit;

/// <summary>
/// One thing that happened, as the caller wants it recorded. Actor fields are optional: when they
/// are left out the writer fills them from the request that is running, which is the normal case for
/// a change made through the API.
/// </summary>
public sealed record AuditEntry(
    AuditAction Action,
    string EntityName,
    string? EntityId = null,
    object? OldValues = null,
    object? NewValues = null,
    Guid? ActorUserId = null,
    string? ActorEmail = null,
    string? ActorRole = null
);
