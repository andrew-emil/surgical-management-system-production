namespace SurgeryManagementSystem.Shared.ApiResponses;

public record AuthResult(
    string Token,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAt
)
{
    public AuthResult(string token, string refreshToken)
        : this(token, refreshToken, default)
    {
    }
}
