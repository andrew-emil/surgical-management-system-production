using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

public class EncryptionSettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "Encryption")
{
    public string Key => GetRequiredString(nameof(Key));
}
