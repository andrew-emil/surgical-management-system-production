namespace SurgeryManagementSystem.Core.IServices;

/// <summary>One one-time code that was just issued, kept in memory for development only.</summary>
public sealed record IssuedOtp(string Email, string Code, DateTimeOffset IssuedAt);

/// <summary>
/// Development-only trap for the one-time code that was just issued. Only the SHA-256 hash of a
/// code is stored, so the plain code cannot be read back from the database; this sink keeps the
/// last code per address in process memory so a developer or an end-to-end test can read it.
/// <para>
/// It is a no-op unless <c>Dev:ExposeOtp</c> is on <b>and</b> the host runs in Development.
/// Memory-only, so it is per instance: with more than one API container, the code is only in the
/// instance that issued it. Nothing here is ever written to disk or to the logs.
/// </para>
/// </summary>
public interface IDevOtpSink
{
    /// <summary>True only in Development with <c>Dev:ExposeOtp</c> on.</summary>
    bool IsEnabled { get; }

    /// <summary>Remembers the code that was just issued for an address. No-op when disabled.</summary>
    void Record(string email, string code);

    /// <summary>The most recent code issued for an address, or null. Null when disabled.</summary>
    IssuedOtp? GetLatest(string email);
}
