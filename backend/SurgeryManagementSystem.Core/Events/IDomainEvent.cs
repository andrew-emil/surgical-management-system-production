namespace SurgeryManagementSystem.Core.Events;

public interface IDomainEvent
{
    DateTimeOffset OccurredAt { get; }
}
