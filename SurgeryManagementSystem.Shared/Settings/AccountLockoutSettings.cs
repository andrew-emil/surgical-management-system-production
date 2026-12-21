using Microsoft.Extensions.Configuration;

namespace SurgeryManagementSystem.Shared.Settings;

/// <summary>
/// Per-account brute-force protection, read from the "AccountLockout" section.
/// The counter is stored on the user row, so it is shared by every API instance and
/// survives restarts and redeploys.
/// </summary>
public class AccountLockoutSettings(IConfiguration configuration)
    : ConfigurationSettingsBase(configuration, "AccountLockout")
{
    /// <summary>Consecutive wrong passwords before the account is locked.</summary>
    public int MaxFailedAttempts => GetInt(nameof(MaxFailedAttempts), 5);

    /// <summary>
    /// How long the account stays locked once the threshold is reached. An hour by default: it is
    /// long enough to make guessing pointless and short enough that a locked doctor is not stuck
    /// until someone intervenes.
    /// </summary>
    public int LockoutMinutes => GetInt(nameof(LockoutMinutes), 60);
}
