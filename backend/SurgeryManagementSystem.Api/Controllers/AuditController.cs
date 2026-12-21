using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Audit;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Api.Controllers;

/// <summary>
/// Read-only: the trail is written by the services that change state, through IAuditWriter, and is
/// never edited or deleted from here.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = PermissionCodes.AuditView)]
public class AuditController(IAuditService auditService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<AuditEntryDto>>> Get(
        [FromQuery] string? action = null,
        [FromQuery] DateTimeOffset? from = null,
        [FromQuery] DateTimeOffset? to = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default
    )
    {
        AuditAction? parsedAction = null;
        if (!string.IsNullOrWhiteSpace(action))
        {
            if (
                !Enum.TryParse(action.Trim(), ignoreCase: true, out AuditAction candidate)
                || !Enum.IsDefined(candidate)
            )
            {
                string allowed = string.Join(", ", Enum.GetNames<AuditAction>());
                throw new BadRequestException(
                    $"Audit action \"{action}\" is not valid. Allowed values: {allowed}"
                );
            }

            parsedAction = candidate;
        }

        return Ok(await auditService.GetAsync(parsedAction, from, to, page, pageSize, ct));
    }
}
