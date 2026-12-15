using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

public class EmailSettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "SmtpSettings")
{
    public string ApiKey => GetRequiredString(nameof(ApiKey));
    public int Port => GetInt(nameof(Port), 587);
    public string Server => GetRequiredString(nameof(Server));
    public string Login => GetRequiredString(nameof(Login));
    public string Password => GetRequiredString(nameof(Password));
    public string FromEmail => GetRequiredString(nameof(FromEmail));
    public string FromName
    {
        get
        {
            string value = GetRequiredString(nameof(FromName));
            return string.IsNullOrWhiteSpace(value) ? "Surgery Management System" : value;
        }
    }

    public string FrontendBaseUrl
    {
        get
        {
            string value = GetRequiredString(nameof(FrontendBaseUrl));
            return (string.IsNullOrWhiteSpace(value) ? "http://localhost:5173" : value).TrimEnd('/');
        }
    }
}
