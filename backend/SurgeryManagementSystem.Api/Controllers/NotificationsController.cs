using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Api.RealTime;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Notifications;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController(
    INotificationService notificationService,
    NotificationStreamer notificationStreamer
) : ControllerBase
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

    /// <summary>
    /// The live notification stream, one per signed-in user. Server-sent events rather than a
    /// websocket: nothing ever travels back up this connection, so a two-way socket bought nothing.
    /// EventSource cannot send an Authorization header, so the access token arrives in the query
    /// string and the bearer handler picks it out for this path only (see JwtEventHandlers).
    /// </summary>
    [HttpGet("stream")]
    public async Task Stream(CancellationToken ct)
    {
        Response.ContentType = "text/event-stream";
        Response.Headers.CacheControl = "no-cache";
        Response.Headers.Connection = "keep-alive";
        // nginx buffers proxied responses by default, and a buffered event stream delivers nothing.
        Response.Headers["X-Accel-Buffering"] = "no";

        Guid userId = GetCurrentUserId();
        using NotificationStreamer.Subscription subscription = notificationStreamer.Subscribe(userId);

        // Opening comment: the client sees the stream connected before the first notification.
        await Response.WriteAsync(": connected\n\n", ct);
        await Response.Body.FlushAsync(ct);

        try
        {
            while (!ct.IsCancellationRequested)
            {
                // Wait for a notification, but never longer than the heartbeat interval: a comment
                // every 20 seconds keeps idle proxies and load balancers from closing the stream,
                // and a write that throws is how a disconnected client is noticed.
                Task<bool> waiting = subscription.Reader.WaitToReadAsync(ct).AsTask();
                Task beat = Task.Delay(TimeSpan.FromSeconds(20), ct);

                if (await Task.WhenAny(waiting, beat) == beat)
                {
                    await Response.WriteAsync(": keep-alive\n\n", ct);
                    await Response.Body.FlushAsync(ct);
                    continue;
                }

                if (!await waiting)
                    break;

                while (subscription.Reader.TryRead(out var notification))
                {
                    string payload = JsonSerializer.Serialize(notification);
                    await Response.WriteAsync($"event: notification\ndata: {payload}\n\n", ct);
                    await Response.Body.FlushAsync(ct);
                }
            }
        }
        catch (OperationCanceledException)
        {
            // The client went away; the subscription is disposed below.
        }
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
