using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

public class JwtSettings(IConfiguration configuration)
{
    public string Key => configuration.GetSection("Jwt").GetValue<string>("Key") ?? string.Empty;
    public string Issuer =>
        configuration.GetSection("Jwt").GetValue<string>("Issuer") ?? string.Empty;
    public string Audience =>
        configuration.GetSection("Jwt").GetValue<string>("Audience") ?? string.Empty;
    public int AccessTokenExpirationMinutes =>
        configuration.GetSection("Jwt").GetValue<int>("AccessTokenExpirationMinutes");
    public int RefreshTokenExpirationDays =>
        configuration.GetSection("Jwt").GetValue<int>("RefreshTokenExpirationDays");
}
