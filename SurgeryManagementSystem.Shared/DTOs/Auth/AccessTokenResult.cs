namespace SurgeryManagementSystem.Shared.DTOs.Auth;

public record AccessTokenResult(string Token, string JwtId, DateTime ExpiresAt);
