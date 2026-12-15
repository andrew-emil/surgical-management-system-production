using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Core.IServices;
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
