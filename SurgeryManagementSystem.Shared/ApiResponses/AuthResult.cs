namespace SurgeryManagementSystem.Shared.ApiResponses;

public record AuthResult(
    string Token,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAt
)
{
    private string _token1;
    private string _token2;

    public AuthResult(string token1, string token2)
    {
        _token1 = token1;
        _token2 = token2;
    }
}
