using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Roles;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RolesController(IRoleService roleService) : ControllerBase
{
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<RoleResponseDto>>> GetAll(CancellationToken ct) =>
        Ok(await roleService.GetAllRolesAsync(ct));

    [HttpGet("permissions"), Authorize]
    public async Task<ActionResult<IReadOnlyList<PermissionDto>>> GetAllPermissions(
        CancellationToken ct
    ) => Ok(await roleService.GetAllPermissionsAsync(ct));

    [HttpGet("{roleId:int}"), Authorize]
    public async Task<ActionResult<RoleResponseDto>> GetById(int roleId, CancellationToken ct) =>
        Ok(await roleService.GetRoleByIdAsync(roleId, ct));

    [HttpGet("{roleId:int}/children"), Authorize]
    public async Task<ActionResult<RoleChildrenResponseDto>> GetChildren(
        int roleId,
        CancellationToken ct
    ) => Ok(await roleService.GetRoleChildrenAsync(roleId, ct));

    [HttpPost, Authorize(Policy = PermissionCodes.RolesManage)]
    public async Task<ActionResult<RoleResponseDto>> Create(
        [FromBody] CreateRoleDto dto,
        CancellationToken ct
    )
    {
        RoleResponseDto role = await roleService.CreateRoleAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { roleId = role.Id }, role);
    }

    [HttpPut("{roleId:int}"), Authorize(Policy = PermissionCodes.RolesManage)]
    public async Task<ActionResult<RoleResponseDto>> Update(
        int roleId,
        [FromBody] UpdateRoleDto dto,
        CancellationToken ct
    ) => Ok(await roleService.UpdateRoleAsync(roleId, dto, ct));

    [HttpDelete("{roleId:int}"), Authorize(Policy = PermissionCodes.RolesManage)]
    public async Task<IActionResult> Delete(int roleId, CancellationToken ct)
    {
        await roleService.DeleteRoleAsync(roleId, ct);
        return NoContent();
    }

    [HttpPut("{roleId:int}/permissions"), Authorize(Policy = PermissionCodes.RolesManage)]
    public async Task<IActionResult> AssignPermissions(
        int roleId,
        [FromBody] AssignPermissionsDto dto,
        CancellationToken ct
    )
    {
        await roleService.AssignPermissionsAsync(roleId, dto.PermissionIds, ct);
        return Ok(new { message = "Role permissions updated successfully" });
    }
}
