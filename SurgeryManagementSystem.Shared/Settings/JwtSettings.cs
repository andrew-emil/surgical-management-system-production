using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

public class JwtSettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "Jwt")
{
    public string Key => GetRequiredString(nameof(Key));
    public string Issuer => GetRequiredString(nameof(Issuer));
    public string Audience => GetRequiredString(nameof(Audience));
    public int AccessTokenExpirationMinutes => GetInt(nameof(AccessTokenExpirationMinutes), 15);
    public int RefreshTokenExpirationDays => GetInt(nameof(RefreshTokenExpirationDays), 90);
}
