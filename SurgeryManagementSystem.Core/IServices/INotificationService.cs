using SurgeryManagementSystem.Shared.DTOs.Notifications;

namespace SurgeryManagementSystem.Core.IServices;

public interface INotificationService
{
    Task EnqueueAsync(CreateNotificationDto dto, CancellationToken ct = default);

    Task<UserNotificationsResponseDto> GetUserNotificationsAsync(
        Guid userId,
        int page = 1,
        int pageSize = 20,
        bool unreadOnly = false,
        CancellationToken ct = default
    );

    Task MarkAsReadAsync(Guid notificationId, Guid userId, CancellationToken ct = default);

    Task<int> MarkAllAsReadAsync(Guid userId, CancellationToken ct = default);
}
