namespace SurgeryManagementSystem.Shared.ApiResponses;

public record VerifyEmailResponseDto(
    Guid Id,
    string FirstName,
    string LastName,
    string Email,
    string? AvatarUrl,
    string RoleName,
    AuthResult AuthResult
);
