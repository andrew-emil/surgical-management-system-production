using Microsoft.AspNetCore.SignalR;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Notifications;

namespace SurgeryManagementSystem.Api.RealTime;

public sealed class SignalRNotificationPusher(IHubContext<NotificationHub> hubContext)
    : INotificationRealtimePusher
{
    public Task PushToUserAsync(
        Guid recipientUserId,
        NotificationResponseDto notification,
        CancellationToken ct = default
    ) =>
        hubContext
            .Clients.User(recipientUserId.ToString())
            .SendAsync("ReceiveNotification", notification, ct);
}
