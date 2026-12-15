using SurgeryManagementSystem.Core.Events;

namespace SurgeryManagementSystem.Service.Events;

public sealed class EventPublisher(InMemoryEventQueue queue) : IEventPublisher
{
    public ValueTask PublishAsync<TEvent>(TEvent @event, CancellationToken ct = default)
        where TEvent : IDomainEvent =>
        queue.Writer.WriteAsync(@event, ct);
}
