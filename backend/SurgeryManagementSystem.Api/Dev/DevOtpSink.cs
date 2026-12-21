using System.Collections.Concurrent;

using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Api.Dev;

/// <summary>
/// In-memory implementation of <see cref="IDevOtpSink"/>. One entry per email address, bounded so
/// a long-running development server cannot grow without limit. Registered as a singleton, so it
/// is per process: nothing is shared between instances and nothing survives a restart.
/// </summary>
public sealed class DevOtpSink : IDevOtpSink
{
    private const int MaxEntries = 500;
    private static readonly TimeSpan MaxAge = TimeSpan.FromHours(1);

    private readonly ConcurrentDictionary<string, IssuedOtp> _latest = new(
        StringComparer.OrdinalIgnoreCase
    );

    public DevOtpSink(
        DevSettings settings,
        IHostEnvironment environment,
        ILogger<DevOtpSink> logger
    )
    {
        IsEnabled = settings.ExposeOtp && environment.IsDevelopment();

        if (IsEnabled)
        {
            logger.LogWarning(
                "Dev:ExposeOtp is on: one-time codes are readable at GET /api/dev/otp?email=... "
                    + "for this Development instance only. Never enable this outside Development."
            );
        }
    }

    public bool IsEnabled { get; }

    public void Record(string email, string code)
    {
        if (!IsEnabled || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(code))
            return;

        PruneIfNeeded();
        _latest[Normalize(email)] = new IssuedOtp(email.Trim(), code, DateTimeOffset.UtcNow);
    }

    public IssuedOtp? GetLatest(string email)
    {
        if (!IsEnabled || string.IsNullOrWhiteSpace(email))
            return null;

        return _latest.TryGetValue(Normalize(email), out IssuedOtp? entry) ? entry : null;
    }

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();

    private void PruneIfNeeded()
    {
        if (_latest.Count < MaxEntries)
            return;

        DateTimeOffset cutoff = DateTimeOffset.UtcNow - MaxAge;
        foreach (var (key, entry) in _latest)
        {
            if (entry.IssuedAt < cutoff)
                _latest.TryRemove(key, out _);
        }

        if (_latest.Count < MaxEntries)
            return;

        // Still full: drop the oldest entries. Development only, so a blunt trim is enough.
        foreach (
            var key in _latest
                .OrderBy(pair => pair.Value.IssuedAt)
                .Take(_latest.Count - MaxEntries + 1)
                .Select(pair => pair.Key)
                .ToList()
        )
        {
            _latest.TryRemove(key, out _);
        }
    }
}
