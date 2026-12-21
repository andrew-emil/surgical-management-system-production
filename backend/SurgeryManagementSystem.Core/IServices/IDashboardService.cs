using SurgeryManagementSystem.Shared.DTOs.Dashboard;

namespace SurgeryManagementSystem.Core.IServices;

public interface IDashboardService
{
    Task<DashboardCountsDto> GetCountsAsync(CancellationToken ct = default);

    /// <summary>Outcomes per month, oldest first. An empty list is a valid answer with no data.</summary>
    Task<IReadOnlyList<SuccessRatePointDto>> GetSuccessRatesAsync(CancellationToken ct = default);

    /// <summary>Complications unnested per month, oldest first.</summary>
    Task<IReadOnlyList<ComplicationTrendPointDto>> GetComplicationTrendsAsync(
        CancellationToken ct = default
    );
}
