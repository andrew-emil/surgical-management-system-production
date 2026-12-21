using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Affiliations;

namespace SurgeryManagementSystem.Api.Controllers;

/// <summary>
/// The affiliation list is readable without a token because the registration form needs it before
/// the visitor has an account. It exposes only names and locations, which the form shows anyway.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class AffiliationsController(IAffiliationService affiliationService) : ControllerBase
{
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<AffiliationSummaryDto>>> GetAll(
        CancellationToken ct
    ) => Ok(await affiliationService.GetAllAsync(ct));
}
