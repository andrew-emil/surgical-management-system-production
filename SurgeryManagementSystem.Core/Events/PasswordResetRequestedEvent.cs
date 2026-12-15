namespace SurgeryManagementSystem.Core.Events;

public sealed record PasswordResetRequestedEvent(
    Guid UserId,
    string Email,
    string FirstName,
    string ResetToken,
    int ExpirationMinutes
) : IDomainEvent
{
    public DateTimeOffset OccurredAt { get; } = DateTimeOffset.UtcNow;
}
