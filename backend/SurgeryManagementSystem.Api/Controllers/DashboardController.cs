using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Dashboard;

namespace SurgeryManagementSystem.Api.Controllers;

/// <summary>
/// The admin dashboard cards. Each answers real aggregates; with no data the lists are empty and the
/// cards already say "no data yet".
/// </summary>
[ApiController]
[Route("api/dashboard")]
[Authorize(Policy = PermissionCodes.AdminDashboardView)]
public class DashboardController(IDashboardService dashboardService) : ControllerBase
{
    [HttpGet("counts")]
    public async Task<ActionResult<DashboardCountsDto>> GetCounts(CancellationToken ct) =>
        Ok(await dashboardService.GetCountsAsync(ct));

    [HttpGet("success-rates")]
    public async Task<ActionResult<IReadOnlyList<SuccessRatePointDto>>> GetSuccessRates(
        CancellationToken ct
    ) => Ok(await dashboardService.GetSuccessRatesAsync(ct));

    [HttpGet("complication-trends")]
    public async Task<ActionResult<IReadOnlyList<ComplicationTrendPointDto>>> GetComplicationTrends(
        CancellationToken ct
    ) => Ok(await dashboardService.GetComplicationTrendsAsync(ct));
}
