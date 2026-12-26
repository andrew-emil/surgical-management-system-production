using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Affiliations;

namespace SurgeryManagementSystem.Api.Controllers;

/// <summary>
/// The affiliation list is readable without a token because the registration form needs it before
/// the visitor has an account. It exposes only names and locations, which the form shows anyway.
/// Everything else here needs a token, and writing needs affiliations.manage.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class AffiliationsController(IAffiliationService affiliationService) : ControllerBase
{
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<AffiliationSummaryDto>>> GetAll(
        CancellationToken ct
    ) => Ok(await affiliationService.GetAllAsync(ct));

    [HttpGet("{affiliationId:int}"), Authorize]
    public async Task<ActionResult<AffiliationDetailDto>> GetById(
        int affiliationId,
        CancellationToken ct
    ) => Ok(await affiliationService.GetByIdAsync(affiliationId, ct));

    [HttpPost, Authorize(Policy = PermissionCodes.AffiliationsManage)]
    public async Task<ActionResult<AffiliationDetailDto>> Create(
        [FromBody] CreateAffiliationDto dto,
        CancellationToken ct
    )
    {
        AffiliationDetailDto created = await affiliationService.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { affiliationId = created.Id }, created);
    }

    [HttpPut("{affiliationId:int}"), Authorize(Policy = PermissionCodes.AffiliationsManage)]
    public async Task<ActionResult<AffiliationDetailDto>> Update(
        int affiliationId,
        [FromBody] UpdateAffiliationDto dto,
        CancellationToken ct
    ) => Ok(await affiliationService.UpdateAsync(affiliationId, dto, ct));

    [HttpDelete("{affiliationId:int}"), Authorize(Policy = PermissionCodes.AffiliationsManage)]
    public async Task<IActionResult> Delete(int affiliationId, CancellationToken ct)
    {
        await affiliationService.DeleteAsync(affiliationId, ct);
        return NoContent();
    }
}
