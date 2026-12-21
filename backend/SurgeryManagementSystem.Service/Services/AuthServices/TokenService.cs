using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

using Microsoft.IdentityModel.Tokens;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Auth;
using SurgeryManagementSystem.Shared.Helpers;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service.Services.AuthServices;

public class TokenService : ITokenService
{
    private readonly JwtSettings _settings;
    private readonly byte[] _key;

    public TokenService(JwtSettings settings)
    {
        _settings = settings;
        _key = Encoding.UTF8.GetBytes(_settings.Key);

        if (_key.Length < 32)
            throw new InvalidOperationException("JWT signing key must be at least 32 bytes.");
        if (_settings.AccessTokenExpirationMinutes <= 0)
            throw new InvalidOperationException("Access token expiration must be greater than zero.");
        if (_settings.RefreshTokenExpirationDays <= 0)
            throw new InvalidOperationException("Refresh token expiration must be greater than zero.");
    }

    public AccessTokenResult GenerateAccessToken(User user, IReadOnlyCollection<string> permissions)
    {
        string jwtId = Guid.NewGuid().ToString();
        DateTime utcNow = DateTime.UtcNow;
        DateTime expiresAt = utcNow.AddMinutes(_settings.AccessTokenExpirationMinutes);

        List<Claim> claims =
        [
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(JwtRegisteredClaimNames.Jti, jwtId),
            new("token_version", user.TokenVersion.ToString()),
        ];

        if (user.RoleId is int roleId)
            claims.Add(new("role_id", roleId.ToString()));

        if (!string.IsNullOrWhiteSpace(user.Role?.Name))
            claims.Add(new("role", user.Role.Name));

        foreach (string permission in permissions.Distinct())
            claims.Add(new("permission", permission));

        var signingCredentials = new SigningCredentials(
            new SymmetricSecurityKey(_key),
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: _settings.Issuer,
            audience: _settings.Audience,
            claims: claims,
            notBefore: utcNow,
            expires: expiresAt,
            signingCredentials: signingCredentials
        );

        string encodedToken = new JwtSecurityTokenHandler().WriteToken(token);
        return new AccessTokenResult(encodedToken, jwtId, expiresAt);
    }

    public RefreshTokenResult GenerateRefreshToken()
    {
        string plainToken = CryptoHelper.GenerateToken();
        string tokenHash = CryptoHelper.Sha256(plainToken);
        DateTimeOffset expiresAt = DateTimeOffset.UtcNow.AddDays(_settings.RefreshTokenExpirationDays);

        return new RefreshTokenResult(plainToken, tokenHash, expiresAt);
    }
}
