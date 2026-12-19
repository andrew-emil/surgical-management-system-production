using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace SurgeryManagementSystem.Shared.DTOs.Users;

public record UserDepartmentDto(int Id, string Name);

public record UserAffiliationDto(
    int Id,
    string Name,
    string Address,
    string City,
    string Country,
    string? LogoUrl
);

public record UserProfileDto(
    Guid Id,
    string FirstName,
    string LastName,
    string Email,
    string PhoneNumber,
    string? AvatarUrl,
    string AccountStatus,
    string? RoleName,
    int? RoleId,
    UserDepartmentDto? Department,
    UserAffiliationDto? Affiliation,
    int TotalVerifiedProcedures,
    decimal AveragePerformanceRating,
    DateTimeOffset? LastLoginAt
);

public record UpdateAccountDto
{
    [MaxLength(50)]
    public string? FirstName { get; init; }

    [MaxLength(50)]
    public string? LastName { get; init; }

    [EmailAddress]
    [MaxLength(256)]
    public string? Email { get; init; }

    [MaxLength(20)]
    public string? PhoneNumber { get; init; }

    public string? OldPassword { get; init; }

    [StringLength(50, MinimumLength = 8)]
    public string? NewPassword { get; init; }

    public IFormFile? Avatar { get; init; }
}

public record UpdateAccountResponseDto(
    UserProfileDto Profile,
    string AccessToken,
    DateTime AccessTokenExpiresAt
);

public record UserTrainingProgressDto(
    int ProcedureTypeId,
    string ProcedureName,
    string SupervisionCategory,
    int CompletedCount,
    int RequiredCount,
    int RemainingCount,
    decimal CompletionPercentage,
    DateTimeOffset? LastCompletedAt
);
