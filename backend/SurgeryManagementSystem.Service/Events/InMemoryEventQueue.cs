using System.Threading.Channels;
using SurgeryManagementSystem.Core.Events;

namespace SurgeryManagementSystem.Service.Events;

public sealed class InMemoryEventQueue
{
    private readonly Channel<IDomainEvent> _channel = Channel.CreateUnbounded<IDomainEvent>(
        new UnboundedChannelOptions { SingleReader = true }
    );

    public ChannelWriter<IDomainEvent> Writer => _channel.Writer;
    public ChannelReader<IDomainEvent> Reader => _channel.Reader;
}
