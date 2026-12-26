using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.SurgicalRoles;

namespace SurgeryManagementSystem.Api.Controllers;

/// <summary>
/// Reads are open to any authenticated user because the team and request screens name these roles;
/// writing is what the surgicalroles.manage permission guards.
/// </summary>
[ApiController]
[Route("api/surgical-role")]
public class SurgicalRolesController(ISurgicalRoleService surgicalRoleService) : ControllerBase
{
    [HttpGet, Authorize]
    public async Task<ActionResult<IReadOnlyList<SurgicalRoleDto>>> GetAll(CancellationToken ct) =>
        Ok(await surgicalRoleService.GetAllAsync(ct));

    [HttpGet("{surgicalRoleId:int}"), Authorize]
    public async Task<ActionResult<SurgicalRoleDto>> GetById(
        int surgicalRoleId,
        CancellationToken ct
    ) => Ok(await surgicalRoleService.GetByIdAsync(surgicalRoleId, ct));

    [HttpPost, Authorize(Policy = PermissionCodes.SurgicalRolesManage)]
    public async Task<ActionResult<SurgicalRoleDto>> Create(
        [FromBody] CreateSurgicalRoleDto dto,
        CancellationToken ct
    )
    {
        SurgicalRoleDto created = await surgicalRoleService.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { surgicalRoleId = created.Id }, created);
    }

    [HttpPut("{surgicalRoleId:int}"), Authorize(Policy = PermissionCodes.SurgicalRolesManage)]
    public async Task<ActionResult<SurgicalRoleDto>> Update(
        int surgicalRoleId,
        [FromBody] UpdateSurgicalRoleDto dto,
        CancellationToken ct
    ) => Ok(await surgicalRoleService.UpdateAsync(surgicalRoleId, dto, ct));

    [HttpDelete("{surgicalRoleId:int}"), Authorize(Policy = PermissionCodes.SurgicalRolesManage)]
    public async Task<IActionResult> Delete(int surgicalRoleId, CancellationToken ct)
    {
        await surgicalRoleService.DeleteAsync(surgicalRoleId, ct);
        return NoContent();
    }
}
