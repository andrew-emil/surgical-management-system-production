using Microsoft.Extensions.Configuration;

using SurgeryManagementSystem.Shared;

namespace SurgeryManagementSystem.Api.Security;

/// <summary>
/// Request limits, read from the "RateLimiting" configuration section.
/// Windows are fixed windows; every limit is per client IP (or per user once authenticated).
/// </summary>
public class RateLimitingSettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "RateLimiting")
{
    public bool Enabled => GetBool(nameof(Enabled), true);

    /// <summary>Requests allowed per window across the whole API.</summary>
    public int GlobalPermitLimit => GetInt(nameof(GlobalPermitLimit), 300);

    public int GlobalWindowSeconds => GetInt(nameof(GlobalWindowSeconds), 60);

    /// <summary>Requests allowed per window on the auth endpoints (refresh, logout, reset...).</summary>
    public int AuthPermitLimit => GetInt(nameof(AuthPermitLimit), 20);

    public int AuthWindowSeconds => GetInt(nameof(AuthWindowSeconds), 60);

    /// <summary>
    /// Requests allowed per window on credential and OTP endpoints (login, verify).
    /// Deliberately tight: this is the limit that slows credential stuffing and OTP guessing.
    /// </summary>
    public int StrictAuthPermitLimit => GetInt(nameof(StrictAuthPermitLimit), 6);

    public int StrictAuthWindowSeconds => GetInt(nameof(StrictAuthWindowSeconds), 60);
}
