using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.SurgicalRoles;

public record SurgicalRoleDto(int Id, string Name, string? Description);

public record CreateSurgicalRoleDto
{
    [Required]
    [MaxLength(200)]
    public required string Name { get; init; }

    [MaxLength(500)]
    public string? Description { get; init; }
}

public record UpdateSurgicalRoleDto
{
    [Required]
    [MaxLength(200)]
    public required string Name { get; init; }

    [MaxLength(500)]
    public string? Description { get; init; }
}
