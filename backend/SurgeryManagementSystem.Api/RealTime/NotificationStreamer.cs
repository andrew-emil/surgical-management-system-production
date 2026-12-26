using System.Collections.Concurrent;
using System.Threading.Channels;

using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Notifications;

namespace SurgeryManagementSystem.Api.RealTime;

/// <summary>
/// Fans a notification out to every open stream a user has. One bounded channel per connection, so a
/// client that stops reading cannot grow the server's memory: the oldest notification is dropped
/// instead. Registered as a singleton, and it holds nothing but the live channels.
/// </summary>
public sealed class NotificationStreamer : INotificationRealtimePusher
{
    private const int PerConnectionBuffer = 100;

    private readonly ConcurrentDictionary<
        Guid,
        ConcurrentDictionary<Guid, Channel<NotificationResponseDto>>
    > _streams = new();

    /// <summary>Opens one stream for a user. Disposing it closes and removes that stream.</summary>
    public Subscription Subscribe(Guid userId)
    {
        Guid connectionId = Guid.NewGuid();
        var channel = Channel.CreateBounded<NotificationResponseDto>(
            new BoundedChannelOptions(PerConnectionBuffer)
            {
                FullMode = BoundedChannelFullMode.DropOldest,
                SingleReader = true,
                SingleWriter = false,
            }
        );

        ConcurrentDictionary<Guid, Channel<NotificationResponseDto>> forUser = _streams.GetOrAdd(
            userId,
            _ => new ConcurrentDictionary<Guid, Channel<NotificationResponseDto>>()
        );
        forUser[connectionId] = channel;

        return new Subscription(
            () =>
            {
                if (_streams.TryGetValue(userId, out var streams))
                {
                    if (
                        streams.TryRemove(
                            connectionId,
                            out Channel<NotificationResponseDto>? removed
                        )
                    )
                        removed.Writer.TryComplete();

                    if (streams.IsEmpty)
                        _streams.TryRemove(userId, out _);
                }
            },
            channel.Reader
        );
    }

    public Task PushToUserAsync(
        Guid recipientUserId,
        NotificationResponseDto notification,
        CancellationToken ct = default
    )
    {
        if (!_streams.TryGetValue(recipientUserId, out var streams))
            return Task.CompletedTask;

        foreach (Channel<NotificationResponseDto> channel in streams.Values)
            channel.Writer.TryWrite(notification);

        return Task.CompletedTask;
    }

    public sealed class Subscription : IDisposable
    {
        private readonly Action _close;

        public Subscription(Action close, ChannelReader<NotificationResponseDto> reader)
        {
            _close = close;
            Reader = reader;
        }

        public ChannelReader<NotificationResponseDto> Reader { get; }

        public void Dispose() => _close();
    }
}
