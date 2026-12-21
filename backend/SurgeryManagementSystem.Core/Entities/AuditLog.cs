using System.Net;

using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Append-only audit log migrated from MongoDB AuditTrail collection.
/// Stores actor snapshots and redacted JSONB state payloads.
/// </summary>
public class AuditLog
{
    public long Id { get; set; }
    public Guid? ActorUserId { get; set; }

    /// <summary>
    /// Snapshot of actor email so audit history survives user hard-deletion or email changes.
    /// </summary>
    public string? ActorEmailSnapshot { get; set; }
    public string? ActorRoleSnapshot { get; set; }

    public AuditAction Action { get; set; }
    public string EntityName { get; set; } = string.Empty;
    public string? EntityId { get; set; }

    public string? OldValues { get; set; }
    public string? NewValues { get; set; }

    public IPAddress? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    // Navigations
    public User? ActorUser { get; set; }
}
