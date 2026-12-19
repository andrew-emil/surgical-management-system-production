using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Events;

public sealed record NotificationRequestedEvent(
    Guid RecipientUserId,
    NotificationType Type,
    string Title,
    string Message,
    string? ReferenceEntityType = null,
    Guid? ReferenceEntityId = null,
    bool SendEmail = true
) : IDomainEvent
{
    public DateTimeOffset OccurredAt { get; } = DateTimeOffset.UtcNow;
}

public sealed record RoleNotificationRequestedEvent(
    string RoleName,
    NotificationType Type,
    string Title,
    string Message,
    string? ReferenceEntityType = null,
    Guid? ReferenceEntityId = null,
    bool SendEmail = true
) : IDomainEvent
{
    public DateTimeOffset OccurredAt { get; } = DateTimeOffset.UtcNow;
}
