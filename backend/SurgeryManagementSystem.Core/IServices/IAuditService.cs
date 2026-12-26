using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Audit;

namespace SurgeryManagementSystem.Core.IServices;

public interface IAuditService
{
    Task<PagedResult<AuditEntryDto>> GetAsync(
        AuditAction? action,
        DateTimeOffset? from,
        DateTimeOffset? to,
        int page,
        int pageSize,
        CancellationToken ct = default
    );
}
