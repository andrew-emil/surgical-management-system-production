using SurgeryManagementSystem.Core.Audit;

namespace SurgeryManagementSystem.Core.IServices;

/// <summary>
/// The write path for the audit trail. Deliberately explicit: an interceptor would also record
/// refresh-token rotation on every request and bury the rows that matter.
/// </summary>
public interface IAuditWriter
{
    /// <summary>
    /// Stages a row on the caller's unit of work, so the audit row commits together with the change
    /// it records and never describes a change that rolled back.
    /// </summary>
    Task WriteAsync(AuditEntry entry, CancellationToken ct = default);

    /// <summary>
    /// Stages and commits immediately. For events that end in an exception, such as a failed login,
    /// where there is no later commit to ride along with.
    /// </summary>
    Task WriteNowAsync(AuditEntry entry, CancellationToken ct = default);
}
