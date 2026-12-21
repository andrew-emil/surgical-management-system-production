using SurgeryManagementSystem.Shared.DTOs.Notifications;

namespace SurgeryManagementSystem.Core.IServices;

public interface INotificationRealtimePusher
{
    Task PushToUserAsync(
        Guid recipientUserId,
        NotificationResponseDto notification,
        CancellationToken ct = default
    );
}
