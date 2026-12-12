using System.Net;

using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Stores hashed, single-use, strictly expiring security tokens (OTP, activation, password reset).
/// Replaces plaintext/non-expiring columns previously embedded on User.
/// </summary>
public class UserSecurityToken
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public SecurityTokenPurpose Purpose { get; set; }

    public string TokenHash { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? ConsumedAt { get; set; }

    public short AttemptCount { get; set; }
    public short MaxAttempts { get; set; } = 5;

    public IPAddress? CreatedByIp { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    // Navigation
    public User User { get; set; } = null!;
}
