namespace SurgeryManagementSystem.Shared.DTOs.Auth;

/// <summary>
/// What the browser is allowed to know about the signed-in user: enough to render the shell and
/// decide what to show, never the source of truth for access, which the API enforces per request.
/// </summary>
public record MeResponseDto(
    Guid Id,
    string FirstName,
    string LastName,
    string Name,
    string Email,
    string? AvatarUrl,
    string AccountStatus,
    int? RoleId,
    string? RoleName,
    IReadOnlyCollection<string> Permissions
);
