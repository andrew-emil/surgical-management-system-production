using System.Net;

using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Persists hashed JWT refresh tokens with family-based rotation and reuse detection.
/// </summary>
public class RefreshToken
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }

    /// <summary>
    /// SHA-256 / HMAC-SHA256 hash of the opaque refresh token; plaintext token is never stored.
    /// </summary>
    public string TokenHash { get; set; } = string.Empty;

    /// <summary>
    /// Identifies a login session rotation chain; reuse of a rotated token revokes the entire family.
    /// </summary>
    public Guid TokenFamilyId { get; set; }

    public Guid? ReplacedByTokenId { get; set; }

    /// <summary>
    /// Paired JWT access token identifier (jti claim).
    /// </summary>
    public string? JwtId { get; set; }

    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public IPAddress? CreatedByIp { get; set; }
    public string? UserAgent { get; set; }
    public string? DeviceName { get; set; }

    public DateTimeOffset? RevokedAt { get; set; }
    public IPAddress? RevokedByIp { get; set; }
    public RefreshTokenRevocationReason? RevocationReason { get; set; }

    public bool IsExpired => DateTimeOffset.UtcNow >= ExpiresAt;
    public bool IsRevoked => RevokedAt is not null;
    public bool IsActive => !IsRevoked && !IsExpired;

    // Navigations
    public User User { get; set; } = null!;
    public RefreshToken? ReplacedByToken { get; set; }
}
