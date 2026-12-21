using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Departments;

public record DepartmentAffiliationDto(
    int Id,
    string Name,
    string City,
    string Country,
    string? LogoUrl
);

public record DepartmentResponseDto(
    int Id,
    string Name,
    int AffiliationId,
    DepartmentAffiliationDto? Affiliation
);

public record DepartmentDoctorDto(
    Guid Id,
    string FirstName,
    string LastName,
    string FullName,
    string Email,
    string PhoneNumber,
    string? AvatarUrl,
    string RoleName
);

public record CreateDepartmentDto
{
    [Required]
    [MaxLength(150)]
    public required string Name { get; init; }

    [Range(1, int.MaxValue)]
    public int AffiliationId { get; init; }
}

public record UpdateDepartmentDto
{
    [Required]
    [MaxLength(150)]
    public required string Name { get; init; }
}
