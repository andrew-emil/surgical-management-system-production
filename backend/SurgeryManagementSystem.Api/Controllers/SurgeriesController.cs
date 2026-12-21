using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Surgeries;

namespace SurgeryManagementSystem.Api.Controllers;

/// <summary>
/// The surgeries API. Every action needs a token, and every read goes through the same visibility
/// rule in the service: a surgery the caller may not see answers 404, so the API never confirms that
/// it exists to someone who cannot open it.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SurgeriesController(ISurgeryService surgeryService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<SurgerySummaryDto>>> List(
        [FromQuery] string? search = null,
        [FromQuery] string? status = null,
        [FromQuery] bool mine = false,
        [FromQuery] int? affiliationId = null,
        [FromQuery] DateTimeOffset? from = null,
        [FromQuery] DateTimeOffset? to = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default
    ) =>
        Ok(
            await surgeryService.ListAsync(
                GetCurrentUserId(),
                new SurgeryListQuery(search, status, mine, affiliationId, from, to, page, pageSize),
                ct
            )
        );

    [HttpPost]
    public async Task<ActionResult<SurgeryDetailDto>> Create(
        [FromBody] CreateSurgeryDto dto,
        CancellationToken ct = default
    )
    {
        SurgeryDetailDto created = await surgeryService.CreateAsync(GetCurrentUserId(), dto, ct);
        return CreatedAtAction(nameof(GetById), new { surgeryId = created.Id }, created);
    }

    [HttpPut("{surgeryId:guid}")]
    public async Task<ActionResult<SurgeryDetailDto>> Update(
        Guid surgeryId,
        [FromBody] UpdateSurgeryDto dto,
        CancellationToken ct = default
    ) => Ok(await surgeryService.UpdateAsync(GetCurrentUserId(), surgeryId, dto, ct));

    [HttpDelete("{surgeryId:guid}")]
    public async Task<IActionResult> Delete(Guid surgeryId, CancellationToken ct = default)
    {
        await surgeryService.DeleteAsync(GetCurrentUserId(), surgeryId, ct);
        return NoContent();
    }

    [HttpGet("open-slots")]
    public async Task<ActionResult<PagedResult<SurgerySummaryDto>>> OpenSlots(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default
    ) => Ok(await surgeryService.OpenSlotsAsync(GetCurrentUserId(), page, pageSize, ct));

    [HttpGet("{surgeryId:guid}")]
    public async Task<ActionResult<SurgeryDetailDto>> GetById(
        Guid surgeryId,
        CancellationToken ct = default
    ) => Ok(await surgeryService.GetAsync(GetCurrentUserId(), surgeryId, ct));

    [HttpGet("{surgeryId:guid}/form")]
    public async Task<ActionResult<SurgeryFormDto>> GetForm(
        Guid surgeryId,
        CancellationToken ct = default
    ) => Ok(await surgeryService.GetFormAsync(GetCurrentUserId(), surgeryId, ct));

    /// <summary>The caller's id from the token's subject, which every signed-in request carries.</summary>
    private Guid GetCurrentUserId()
    {
        string? subject =
            User.FindFirst("sub")?.Value
            ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        if (!Guid.TryParse(subject, out Guid userId))
            throw new UnauthorizedAccessException("The access token carries no usable subject.");

        return userId;
    }
}
