using System.Reflection;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SurgeryManagementSystem.Core.Events;

namespace SurgeryManagementSystem.Service.Events;

public sealed class EventDispatcherBackgroundService(
    InMemoryEventQueue queue,
    IServiceScopeFactory scopeFactory,
    ILogger<EventDispatcherBackgroundService> logger
) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (IDomainEvent domainEvent in queue.Reader.ReadAllAsync(stoppingToken))
        {
            Type eventType = domainEvent.GetType();
            Type handlerInterfaceType = typeof(IEventHandler<>).MakeGenericType(eventType);
            MethodInfo? handleMethod = handlerInterfaceType.GetMethod(
                nameof(IEventHandler<IDomainEvent>.HandleAsync)
            );

            if (handleMethod is null)
                continue;

            await using AsyncServiceScope scope = scopeFactory.CreateAsyncScope();
            IEnumerable<object?> handlers = scope.ServiceProvider.GetServices(handlerInterfaceType);

            foreach (object? handler in handlers)
            {
                if (handler is null)
                    continue;

                try
                {
                    await (Task)handleMethod.Invoke(handler, [domainEvent, stoppingToken])!;
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    throw;
                }
                catch (Exception ex)
                {
                    logger.LogError(
                        ex,
                        "Error handling domain event {EventType} in handler {HandlerType}",
                        eventType.Name,
                        handler.GetType().Name
                    );
                }
            }
        }
    }
}
