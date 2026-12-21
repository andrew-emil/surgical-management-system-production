using SurgeryManagementSystem.Core.Enums;


namespace SurgeryManagementSystem.Core.Entities;

public class Notification
{
    public Guid Id { get; set; }
    public Guid RecipientUserId { get; set; }
    public NotificationType Type { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;

    public string? ReferenceEntityType { get; set; }
    public Guid? ReferenceEntityId { get; set; }

    public bool IsRead { get; set; }
    public DateTimeOffset? ReadAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    // Navigations
    public User RecipientUser { get; set; } = null!;
}
