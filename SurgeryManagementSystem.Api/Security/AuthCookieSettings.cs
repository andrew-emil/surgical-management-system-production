using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

using SurgeryManagementSystem.Shared;

namespace SurgeryManagementSystem.Api.Security;

/// <summary>
/// Refresh-token cookie flags, read from the "AuthCookie" configuration section so the same
/// build works over plain HTTP in development and behind HTTPS in production.
/// </summary>
public class AuthCookieSettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "AuthCookie")
{
    public bool Secure => GetBool(nameof(Secure), true);

    public SameSiteMode SameSiteMode =>
        Enum.TryParse<SameSiteMode>(GetRequiredString("SameSite"), ignoreCase: true, out var mode)
            ? mode
            : SameSiteMode.None;

    public string? Domain =>
        string.IsNullOrWhiteSpace(GetRequiredString(nameof(Domain)))
            ? null
            : GetRequiredString(nameof(Domain));
}
