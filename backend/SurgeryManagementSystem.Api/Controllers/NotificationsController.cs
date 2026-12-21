using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Notifications;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController(INotificationService notificationService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<UserNotificationsResponseDto>> GetMyNotifications(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] bool unreadOnly = false,
        CancellationToken ct = default
    ) =>
        Ok(
            await notificationService.GetUserNotificationsAsync(
                GetCurrentUserId(),
                page,
                pageSize,
                unreadOnly,
                ct
            )
        );

    [HttpPost, Authorize(Policy = PermissionCodes.NotificationsManage)]
    public async Task<IActionResult> Create(
        [FromBody] CreateNotificationDto dto,
        CancellationToken ct
    )
    {
        await notificationService.EnqueueAsync(dto, ct);
        return Accepted(new { message = "Notification queued for delivery" });
    }

    [HttpGet("unread-count")]
    public async Task<ActionResult<UnreadCountDto>> GetUnreadCount(CancellationToken ct) =>
        Ok(new UnreadCountDto(await notificationService.GetUnreadCountAsync(GetCurrentUserId(), ct)));

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await notificationService.DeleteAsync(id, GetCurrentUserId(), ct);
        return NoContent();
    }

    [HttpPatch("{id:guid}/read")]
    public async Task<IActionResult> MarkAsRead(Guid id, CancellationToken ct)
    {
        await notificationService.MarkAsReadAsync(id, GetCurrentUserId(), ct);
        return Ok(new { message = "Notification marked as read" });
    }

    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllAsRead(CancellationToken ct)
    {
        int updatedCount = await notificationService.MarkAllAsReadAsync(GetCurrentUserId(), ct);
        return Ok(new { updatedCount });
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
