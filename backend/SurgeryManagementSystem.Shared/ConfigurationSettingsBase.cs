using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared;

public abstract class ConfigurationSettingsBase(IConfiguration configuration, string sectionName)
{
    protected IConfigurationSection Section => configuration.GetSection(sectionName);

    protected string GetRequiredString(string key) => Section.GetValue<string>(key) ?? string.Empty;

    protected int GetInt(string key, int defaultValue = 0) =>
        Section.GetValue<int?>(key) ?? defaultValue;

    protected bool GetBool(string key, bool defaultValue = false) =>
        Section.GetValue<bool?>(key) ?? defaultValue;

    protected string[] GetStringArray(string key) => Section.GetSection(key).Get<string[]>() ?? [];
}
