using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Users;

/// <summary>
/// A row of the admin user list: who the account belongs to, what it is attached to, and whether it
/// can sign in. AccountStatus travels as its name.
/// </summary>
public record AdminUserDto(
    Guid Id,
    string FirstName,
    string LastName,
    string FullName,
    string Email,
    string PhoneNumber,
    string? RoleName,
    string? DepartmentName,
    string? AffiliationName,
    string AccountStatus,
    DateTimeOffset? LastLoginAt
);

public record ChangeUserRoleDto
{
    [Range(1, int.MaxValue)]
    public int RoleId { get; init; }
}
