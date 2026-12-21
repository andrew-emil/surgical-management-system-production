using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.ProcedureTypes;

/// <summary>
/// The supervision category travels as its name rather than its number, so a client never has to
/// hold a copy of the enum's ordering.
/// </summary>
public record ProcedureTypeDto(
    int Id,
    string Name,
    string SupervisionCategory,
    string? StandardCptCode
);

public record CreateProcedureTypeDto
{
    [Required]
    [MaxLength(200)]
    public required string Name { get; init; }

    [Required]
    public required string SupervisionCategory { get; init; }

    [MaxLength(20)]
    public string? StandardCptCode { get; init; }
}

public record UpdateProcedureTypeDto
{
    [Required]
    [MaxLength(200)]
    public required string Name { get; init; }

    [Required]
    public required string SupervisionCategory { get; init; }

    [MaxLength(20)]
    public string? StandardCptCode { get; init; }
}

/// <summary>
/// The created row plus the confirmation message the procedure-type form shows, so a 201 answers
/// both the API contract and the existing screen.
/// </summary>
public record ProcedureTypeCreatedResponse(string Message, ProcedureTypeDto ProcedureType);
