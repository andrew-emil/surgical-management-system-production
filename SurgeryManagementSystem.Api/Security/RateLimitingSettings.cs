using Microsoft.Extensions.Configuration;

using SurgeryManagementSystem.Shared;

namespace SurgeryManagementSystem.Api.Security;

/// <summary>
/// Request ceilings, read from the "RateLimiting" configuration section.
///
/// These are anti-abuse ceilings, not account protection: a whole hospital can sit behind one
/// NAT address, so a tight per-IP limit on login would lock out the seventh doctor of the minute.
/// Per-account brute-force protection lives in the account lockout (see AccountLockoutSettings).
/// </summary>
public class RateLimitingSettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "RateLimiting")
{
    public bool Enabled => GetBool(nameof(Enabled), true);

    /// <summary>Requests allowed per window across the whole API, per user or per IP.</summary>
    public int GlobalPermitLimit => GetInt(nameof(GlobalPermitLimit), 300);

    public int GlobalWindowSeconds => GetInt(nameof(GlobalWindowSeconds), 60);

    /// <summary>
    /// Coarse per-IP ceiling for the auth endpoints as a group. Sized for a shared hospital
    /// address, so it slows scripts without getting in the way of a real shift change.
    /// </summary>
    public int AuthIpPermitLimit => GetInt(nameof(AuthIpPermitLimit), 60);

    public int AuthIpWindowSeconds => GetInt(nameof(AuthIpWindowSeconds), 60);
}
