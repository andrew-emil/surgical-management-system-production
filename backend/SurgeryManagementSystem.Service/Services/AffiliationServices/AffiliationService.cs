using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Affiliations;

namespace SurgeryManagementSystem.Service.Services.AffiliationServices;

public class AffiliationService(IUnitOfWork unitOfWork) : IAffiliationService
{
    public async Task<IReadOnlyList<AffiliationSummaryDto>> GetAllAsync(
        CancellationToken ct = default
    ) =>
        await unitOfWork
            .Repository<Affiliation>()
            .Query()
            .AsNoTracking()
            .Where(a => !a.IsDeleted)
            .OrderBy(a => a.Name)
            .Select(a => new AffiliationSummaryDto(a.Id, a.Name, a.City, a.Country, a.LogoUrl))
            .ToListAsync(ct);
}
