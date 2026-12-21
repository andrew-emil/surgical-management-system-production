using SurgeryManagementSystem.Shared.DTOs.Affiliations;

namespace SurgeryManagementSystem.Core.IServices;

public interface IAffiliationService
{
    Task<IReadOnlyList<AffiliationSummaryDto>> GetAllAsync(CancellationToken ct = default);
}
