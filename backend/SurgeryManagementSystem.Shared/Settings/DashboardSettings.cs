using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

/// <summary>
/// The calendar the dashboard's months are measured in. The product is a Cairo hospital system, so
/// the default is Africa/Cairo; set Dashboard:TimeZoneId to change it. An id this host cannot
/// resolve is a configuration error and stops startup rather than quietly falling back to UTC, which
/// would file every surgery between midnight and 02:00 local on the first of a month under the
/// previous month.
/// </summary>
public class DashboardSettings : ConfigurationSettingsBase
{
    public const string DefaultTimeZoneId = "Africa/Cairo";

    public DashboardSettings(IConfiguration configuration)
        : base(configuration, "Dashboard")
    {
        string configured = GetRequiredString(nameof(TimeZoneId));
        TimeZoneId = string.IsNullOrWhiteSpace(configured) ? DefaultTimeZoneId : configured.Trim();
        TimeZone = Resolve(TimeZoneId);
    }

    public string TimeZoneId { get; }

    public TimeZoneInfo TimeZone { get; }

    private static TimeZoneInfo Resolve(string timeZoneId)
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
        }
        catch (Exception ex) when (ex is TimeZoneNotFoundException or InvalidTimeZoneException)
        {
            throw new InvalidOperationException(
                $"Dashboard:TimeZoneId \"{timeZoneId}\" is not a time zone this host knows.",
                ex
            );
        }
    }
}
