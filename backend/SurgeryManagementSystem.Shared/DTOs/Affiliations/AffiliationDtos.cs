using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Affiliations;

public record AffiliationDepartmentDto(int Id, string Name);

/// <summary>
/// The affiliation as the admin screens see it: every column plus its live departments. The
/// institution type travels as its name, like the procedure type's supervision category.
/// </summary>
public record AffiliationDetailDto(
    int Id,
    string Name,
    string InstitutionType,
    string Address,
    string City,
    string Country,
    string? CountryCode,
    string? LogoUrl,
    IReadOnlyList<AffiliationDepartmentDto> Departments
);

public record CreateAffiliationDto
{
    [Required]
    [MaxLength(150)]
    public required string Name { get; init; }

    [Required]
    public required string InstitutionType { get; init; }

    [Required]
    [MaxLength(255)]
    public required string Address { get; init; }

    [Required]
    [MaxLength(100)]
    public required string City { get; init; }

    [Required]
    [MaxLength(100)]
    public required string Country { get; init; }

    [StringLength(2, MinimumLength = 2)]
    public string? CountryCode { get; init; }

    [MaxLength(500)]
    public string? LogoUrl { get; init; }
}

public record UpdateAffiliationDto
{
    [Required]
    [MaxLength(150)]
    public required string Name { get; init; }

    [Required]
    public required string InstitutionType { get; init; }

    [Required]
    [MaxLength(255)]
    public required string Address { get; init; }

    [Required]
    [MaxLength(100)]
    public required string City { get; init; }

    [Required]
    [MaxLength(100)]
    public required string Country { get; init; }

    [StringLength(2, MinimumLength = 2)]
    public string? CountryCode { get; init; }

    [MaxLength(500)]
    public string? LogoUrl { get; init; }
}
