using Microsoft.Extensions.Configuration;

using SurgeryManagementSystem.Shared;

namespace SurgeryManagementSystem.Api.Security;

/// <summary>
/// Allowed frontend origins, read from the "Cors:AllowedOrigins" configuration section
/// (array, or CORS__AllowedOrigins__0 style environment variables).
/// </summary>
public class CorsSettings(IConfiguration configuration) : ConfigurationSettingsBase(configuration, "Cors")
{
    public string[] AllowedOrigins => GetStringArray(nameof(AllowedOrigins));
}
