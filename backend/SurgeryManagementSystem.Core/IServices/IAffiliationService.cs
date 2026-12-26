using SurgeryManagementSystem.Shared.DTOs.Affiliations;

namespace SurgeryManagementSystem.Core.IServices;

public interface IAffiliationService
{
    Task<IReadOnlyList<AffiliationSummaryDto>> GetAllAsync(CancellationToken ct = default);

    Task<AffiliationDetailDto> GetByIdAsync(int affiliationId, CancellationToken ct = default);

    Task<AffiliationDetailDto> CreateAsync(
        CreateAffiliationDto dto,
        CancellationToken ct = default
    );

    Task<AffiliationDetailDto> UpdateAsync(
        int affiliationId,
        UpdateAffiliationDto dto,
        CancellationToken ct = default
    );

    Task DeleteAsync(int affiliationId, CancellationToken ct = default);
}
