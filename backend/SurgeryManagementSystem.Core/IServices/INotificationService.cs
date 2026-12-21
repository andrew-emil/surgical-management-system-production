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

    /// <summary>How many unread notifications the user has, for the drawer badge.</summary>
    Task<int> GetUnreadCountAsync(Guid userId, CancellationToken ct = default);

    /// <summary>
    /// Deletes one of the caller's own notifications. Another user's id answers 404 rather than 403,
    /// so the endpoint never confirms that an id exists.
    /// </summary>
    Task DeleteAsync(Guid notificationId, Guid userId, CancellationToken ct = default);
}
