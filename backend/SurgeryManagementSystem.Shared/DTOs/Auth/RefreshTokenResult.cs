namespace SurgeryManagementSystem.Shared.DTOs.Auth;

public record RefreshTokenResult(string Token, string TokenHash, DateTimeOffset ExpiresAt);
