using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

/// <summary>
/// Development-only switches, read from the "Dev" section. Every flag here is a way to make
/// development easier, so every one of them must be safe to leave at its default in production.
/// </summary>
public class DevSettings(IConfiguration configuration) : ConfigurationSettingsBase(configuration, "Dev")
{
    /// <summary>
    /// Keep the last issued one-time code in memory and expose it on a Development-only endpoint.
    /// Only the hash of a code is stored in the database, so without this a developer or an
    /// end-to-end test cannot read the code that was just emailed.
    /// <para>
    /// Defaults to false everywhere. The endpoint is additionally gated on the hosting
    /// environment being Development, so turning this on in a production settings file does not
    /// expose anything: see README.md, "Development OTP sink".
    /// </para>
    /// </summary>
    public bool ExposeOtp => GetBool(nameof(ExposeOtp), false);
}
