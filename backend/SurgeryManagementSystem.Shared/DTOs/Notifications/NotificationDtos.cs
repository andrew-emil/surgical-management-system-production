using System.ComponentModel.DataAnnotations;
using SurgeryManagementSystem.Shared.ApiResponses;

namespace SurgeryManagementSystem.Shared.DTOs.Notifications;

public record NotificationResponseDto(
    Guid Id,
    string Type,
    string Title,
    string Message,
    string? ReferenceEntityType,
    Guid? ReferenceEntityId,
    bool IsRead,
    DateTimeOffset? ReadAt,
    DateTimeOffset CreatedAt
);

public record UserNotificationsResponseDto(
    PagedResult<NotificationResponseDto> Notifications,
    int UnreadCount
);

public record UnreadCountDto(int UnreadCount);

public record CreateNotificationDto
{
    [Required]
    public Guid RecipientUserId { get; init; }

    [Required]
    [MaxLength(50)]
    public required string Type { get; init; }

    [Required]
    [StringLength(200, MinimumLength = 2)]
    public required string Title { get; init; }

    [Required]
    [StringLength(2000, MinimumLength = 2)]
    public required string Message { get; init; }

    [MaxLength(50)]
    public string? ReferenceEntityType { get; init; }

    public Guid? ReferenceEntityId { get; init; }

    public bool SendEmail { get; init; } = true;
}
