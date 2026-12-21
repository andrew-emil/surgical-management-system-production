namespace SurgeryManagementSystem.Core.Events;

public sealed record UserLoggedInEvent(
    Guid UserId,
    string Email,
    string FirstName,
    string OtpCode,
    int ExpirationMinutes
) : IDomainEvent
{
    public DateTimeOffset OccurredAt { get; } = DateTimeOffset.UtcNow;
}
