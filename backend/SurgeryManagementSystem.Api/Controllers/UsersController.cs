using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Roles;
using SurgeryManagementSystem.Shared.DTOs.Users;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController(IUserService userService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<UserProfileDto>> GetProfile(CancellationToken ct) =>
        Ok(await userService.GetUserProfileAsync(GetCurrentUserId(), ct));

    [HttpPatch]
    public async Task<ActionResult<UpdateAccountResponseDto>> UpdateAccount(
        [FromForm] UpdateAccountDto dto,
        CancellationToken ct
    ) => Ok(await userService.UpdateAccountAsync(GetCurrentUserId(), dto, ct));

    [HttpDelete]
    public async Task<IActionResult> DeleteAccount(CancellationToken ct)
    {
        await userService.DeleteAccountAsync(GetCurrentUserId(), ct);
        return NoContent();
    }

    [HttpGet("training/progress")]
    public async Task<ActionResult<IReadOnlyList<UserTrainingProgressDto>>> GetTrainingProgress(
        CancellationToken ct
    ) => Ok(await userService.GetTrainingProgressAsync(GetCurrentUserId(), ct));

    [HttpGet("roles/requirements")]
    public async Task<ActionResult<IReadOnlyList<RoleTrainingRequirementDto>>> GetRoleRequirements(
        CancellationToken ct
    ) => Ok(await userService.GetRoleRequirementsAsync(GetCurrentUserId(), ct));

    // Registration cannot activate an account on its own: a new applicant is Pending until an
    // administrator approves them, so these three endpoints are what turns a registration into a
    // usable account. They are the API behind the admin pending-users screen.
    [HttpGet("pending"), Authorize(Policy = PermissionCodes.UsersApprove)]
    public async Task<ActionResult<IReadOnlyList<PendingUserDto>>> GetPending(
        CancellationToken ct
    ) => Ok(await userService.GetPendingRegistrationsAsync(ct));

    // The admin list lives on /list because GET /api/users is the signed-in user's own profile and
    // the account screen depends on that answer.
    [HttpGet("list"), Authorize(Policy = PermissionCodes.UsersManage)]
    public async Task<ActionResult<PagedResult<AdminUserDto>>> GetUsers(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        CancellationToken ct = default
    ) => Ok(await userService.GetUsersAsync(page, pageSize, status, ct));

    [HttpPatch("{userId:guid}/role"), Authorize(Policy = PermissionCodes.UsersManage)]
    public async Task<ActionResult<AdminUserDto>> ChangeRole(
        Guid userId,
        [FromBody] ChangeUserRoleDto dto,
        CancellationToken ct
    ) =>
        Ok(await userService.ChangeUserRoleAsync(GetCurrentUserId(), userId, dto.RoleId, ct));

    [HttpPost("{userId:guid}/approve"), Authorize(Policy = PermissionCodes.UsersApprove)]
    public async Task<IActionResult> Approve(Guid userId, CancellationToken ct)
    {
        await userService.ApproveRegistrationAsync(userId, ct);
        return Ok(new { message = "Registration approved" });
    }

    [HttpPost("{userId:guid}/reject"), Authorize(Policy = PermissionCodes.UsersApprove)]
    public async Task<IActionResult> Reject(
        Guid userId,
        [FromBody] RejectUserDto? dto,
        CancellationToken ct
    )
    {
        await userService.RejectRegistrationAsync(userId, dto?.Reason, ct);
        return Ok(new { message = "Registration rejected" });
    }

    private Guid GetCurrentUserId()
    {
        string? rawId =
            User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);

        return Guid.TryParse(rawId, out Guid userId)
            ? userId
            : throw new UnauthorizedException("Unauthorized");
    }
}
