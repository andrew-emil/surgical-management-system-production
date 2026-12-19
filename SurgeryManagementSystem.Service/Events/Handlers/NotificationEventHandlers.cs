using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.Events;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Notifications;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service.Events.Handlers;

public sealed class NotificationRequestedEventHandler(
    IUnitOfWork unitOfWork,
    INotificationRealtimePusher realtimePusher,
    IEmailTemplateRenderer templateRenderer,
    IEmailService emailService,
    EmailSettings emailSettings,
    ILogger<NotificationRequestedEventHandler> logger
) : IEventHandler<NotificationRequestedEvent>
{
    public async Task HandleAsync(NotificationRequestedEvent @event, CancellationToken ct = default)
    {
        var recipient = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => u.Id == @event.RecipientUserId && !u.IsDeleted)
            .Select(u => new { u.Id, u.Email, u.FirstName })
            .FirstOrDefaultAsync(ct);

        if (recipient is null)
        {
            logger.LogWarning(
                "Skipping notification {NotificationType}: recipient user {UserId} not found or deleted",
                @event.Type,
                @event.RecipientUserId
            );
            return;
        }

        string title = @event.Title.Trim();
        string message = @event.Message.Trim();

        var notification = new Notification
        {
            Id = Guid.NewGuid(),
            RecipientUserId = recipient.Id,
            Type = @event.Type,
            Title = title,
            Message = message,
            ReferenceEntityType = @event.ReferenceEntityType?.Trim(),
            ReferenceEntityId = @event.ReferenceEntityId,
            IsRead = false,
            CreatedAt = DateTimeOffset.UtcNow,
        };

        await unitOfWork.Repository<Notification>().AddAsync(notification);
        await unitOfWork.CompleteAsync();

        var dto = new NotificationResponseDto(
            notification.Id,
            notification.Type.ToString(),
            notification.Title,
            notification.Message,
            notification.ReferenceEntityType,
            notification.ReferenceEntityId,
            notification.IsRead,
            notification.ReadAt,
            notification.CreatedAt
        );

        try
        {
            await realtimePusher.PushToUserAsync(recipient.Id, dto, ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(
                ex,
                "Failed to push real-time notification {NotificationId} to user {UserId}",
                notification.Id,
                recipient.Id
            );
        }

        if (@event.SendEmail && !string.IsNullOrWhiteSpace(recipient.Email))
        {
            string categoryBadge = FormatCategoryBadge(@event.Type);
            string preheader = message.Length > 120 ? message[..120] : message;
            string actionUrl = $"{emailSettings.FrontendBaseUrl}/notifications";

            string htmlBody = templateRenderer.RenderWithLayout(
                "Notification",
                new Dictionary<string, string>
                {
                    ["CategoryBadge"] = categoryBadge,
                    ["FirstName"] = recipient.FirstName,
                    ["Title"] = title,
                    ["Message"] = message,
                    ["ActionUrl"] = actionUrl,
                },
                layoutName: "Layout",
                layoutValues: new Dictionary<string, string>
                {
                    ["Title"] = title,
                    ["Preheader"] = preheader,
                }
            );

            await emailService.SendAsync(recipient.Email, title, htmlBody, ct);
        }

        logger.LogInformation(
            "Processed notification {NotificationId} ({NotificationType}) for user {UserId}",
            notification.Id,
            notification.Type,
            recipient.Id
        );
    }

    private static string FormatCategoryBadge(NotificationType type) =>
        type switch
        {
            NotificationType.SurgeryInvite => "Surgery Invitation",
            NotificationType.ParticipationRequest => "Participation Request",
            NotificationType.ParticipationDecision => "Participation Decision",
            NotificationType.ScheduleUpdate => "Schedule Update",
            NotificationType.AccountRegistration => "Account Registration",
            NotificationType.RoleUpdate => "Role Update",
            _ => "Notification",
        };
}

public sealed class RoleNotificationRequestedEventHandler(
    IUnitOfWork unitOfWork,
    IEventPublisher eventPublisher,
    ILogger<RoleNotificationRequestedEventHandler> logger
) : IEventHandler<RoleNotificationRequestedEvent>
{
    public async Task HandleAsync(
        RoleNotificationRequestedEvent @event,
        CancellationToken ct = default
    )
    {
        string targetRole = @event.RoleName.Trim().ToLower();

        List<Guid> recipientIds = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u =>
                !u.IsDeleted
                && u.AccountStatus == AccountStatus.Active
                && u.Role != null
                && u.Role.Name.ToLower() == targetRole
            )
            .Select(u => u.Id)
            .ToListAsync(ct);

        if (recipientIds.Count == 0)
        {
            logger.LogWarning(
                "No active users found with role {RoleName} for notification {NotificationType}",
                @event.RoleName,
                @event.Type
            );
            return;
        }

        foreach (Guid recipientId in recipientIds)
        {
            await eventPublisher.PublishAsync(
                new NotificationRequestedEvent(
                    recipientId,
                    @event.Type,
                    @event.Title,
                    @event.Message,
                    @event.ReferenceEntityType,
                    @event.ReferenceEntityId,
                    @event.SendEmail
                ),
                ct
            );
        }

        logger.LogInformation(
            "Queued {Count} {NotificationType} notifications for role {RoleName}",
            recipientIds.Count,
            @event.Type,
            @event.RoleName
        );
    }
}
