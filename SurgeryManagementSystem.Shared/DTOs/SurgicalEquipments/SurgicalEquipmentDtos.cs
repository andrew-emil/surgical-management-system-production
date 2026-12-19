using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace SurgeryManagementSystem.Shared.DTOs.SurgicalEquipments;

public record SurgicalEquipmentResponseDto(
    int Id,
    string Name,
    string? Description,
    string? PhotoUrl,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt
);

public record CreateSurgicalEquipmentDto
{
    [Required]
    [StringLength(150, MinimumLength = 2)]
    public required string Name { get; init; }

    [MaxLength(500)]
    public string? Description { get; init; }

    public IFormFile? Photo { get; init; }
}

public record UpdateSurgicalEquipmentDto
{
    [StringLength(150, MinimumLength = 2)]
    public string? Name { get; init; }

    [MaxLength(500)]
    public string? Description { get; init; }

    public IFormFile? Photo { get; init; }

    public bool RemovePhoto { get; init; }
}
