using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.Events;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Notifications;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.NotificationServices;

public class NotificationService(IUnitOfWork unitOfWork, IEventPublisher eventPublisher)
    : INotificationService
{
    public async Task EnqueueAsync(CreateNotificationDto dto, CancellationToken ct = default)
    {
        string normalizedType = dto.Type.Trim().Replace("_", string.Empty);
        if (!Enum.TryParse<NotificationType>(normalizedType, ignoreCase: true, out NotificationType parsedType))
            throw new BadRequestException($"Invalid notification type '{dto.Type}'");

        string trimmedTitle = dto.Title.Trim();
        if (trimmedTitle.Length < 2)
            throw new BadRequestException("Notification title must be at least 2 characters");

        string trimmedMessage = dto.Message.Trim();
        if (trimmedMessage.Length < 2)
            throw new BadRequestException("Notification message must be at least 2 characters");

        bool recipientExists = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .AnyAsync(u => u.Id == dto.RecipientUserId && !u.IsDeleted, ct);

        if (!recipientExists)
            throw new NotFoundException("Recipient user not found");

        await eventPublisher.PublishAsync(
            new NotificationRequestedEvent(
                dto.RecipientUserId,
                parsedType,
                trimmedTitle,
                trimmedMessage,
                dto.ReferenceEntityType?.Trim(),
                dto.ReferenceEntityId,
                dto.SendEmail
            ),
            ct
        );
    }

    public async Task<UserNotificationsResponseDto> GetUserNotificationsAsync(
        Guid userId,
        int page = 1,
        int pageSize = 20,
        bool unreadOnly = false,
        CancellationToken ct = default
    )
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        IQueryable<Notification> baseQuery = unitOfWork
            .Repository<Notification>()
            .Query()
            .AsNoTracking()
            .Where(n => n.RecipientUserId == userId);

        int unreadCount = await baseQuery.CountAsync(n => !n.IsRead, ct);

        IQueryable<Notification> filteredQuery = unreadOnly
            ? baseQuery.Where(n => !n.IsRead)
            : baseQuery;

        int totalCount = unreadOnly ? unreadCount : await filteredQuery.CountAsync(ct);
        int totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling((double)totalCount / pageSize);
        if (totalPages > 0 && page > totalPages)
            page = totalPages;

        int skip = (page - 1) * pageSize;

        List<NotificationResponseDto> items = await filteredQuery
            .OrderByDescending(n => n.CreatedAt)
            .ThenByDescending(n => n.Id)
            .Skip(skip)
            .Take(pageSize)
            .Select(n => new NotificationResponseDto(
                n.Id,
                n.Type.ToString(),
                n.Title,
                n.Message,
                n.ReferenceEntityType,
                n.ReferenceEntityId,
                n.IsRead,
                n.ReadAt,
                n.CreatedAt
            ))
            .ToListAsync(ct);

        return new UserNotificationsResponseDto(
            new PagedResult<NotificationResponseDto>(items, totalCount, page, pageSize, totalPages),
            unreadCount
        );
    }

    public async Task MarkAsReadAsync(
        Guid notificationId,
        Guid userId,
        CancellationToken ct = default
    )
    {
        Notification notification = await unitOfWork
            .Repository<Notification>()
            .Query()
            .FirstOrDefaultAsync(n => n.Id == notificationId, ct)
            ?? throw new NotFoundException("Notification not found");

        if (notification.RecipientUserId != userId)
            throw new UnauthorizedException("You are not authorized to modify this notification");

        if (!notification.IsRead)
        {
            notification.IsRead = true;
            notification.ReadAt = DateTimeOffset.UtcNow;
            await unitOfWork.CompleteAsync();
        }
    }

    public async Task<int> MarkAllAsReadAsync(Guid userId, CancellationToken ct = default)
    {
        DateTimeOffset utcNow = DateTimeOffset.UtcNow;
        return await unitOfWork
            .Repository<Notification>()
            .Query()
            .Where(n => n.RecipientUserId == userId && !n.IsRead)
            .ExecuteUpdateAsync(
                s => s.SetProperty(n => n.IsRead, true).SetProperty(n => n.ReadAt, utcNow),
                ct
            );
    }

    public async Task<int> GetUnreadCountAsync(Guid userId, CancellationToken ct = default) =>
        await unitOfWork
            .Repository<Notification>()
            .Query()
            .CountAsync(n => n.RecipientUserId == userId && !n.IsRead, ct);

    public async Task DeleteAsync(
        Guid notificationId,
        Guid userId,
        CancellationToken ct = default
    )
    {
        var repository = unitOfWork.Repository<Notification>();

        // Scoped to the caller in the query itself: someone else's id looks exactly like an id that
        // does not exist, so the answer cannot be used to probe for notifications.
        Notification notification =
            await repository
                .Query()
                .FirstOrDefaultAsync(n => n.Id == notificationId && n.RecipientUserId == userId, ct)
            ?? throw new NotFoundException("Notification not found");

        repository.Delete(notification);
        await unitOfWork.CompleteAsync();
    }
}
