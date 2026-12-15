using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

public class CloudinarySettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "Cloudinary")
{
    public string CloudName => GetRequiredString(nameof(CloudName));
    public string ApiKey => GetRequiredString(nameof(ApiKey));
    public string ApiSecret => GetRequiredString(nameof(ApiSecret));
}
