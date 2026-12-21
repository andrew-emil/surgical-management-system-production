using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Roles;

public record PermissionDto(int Id, string Code, string DisplayName, string Module);

public record RoleSummaryDto(int Id, string Name, int HierarchyLevel);

public record RoleTrainingRequirementDto(
    int Id,
    int ProcedureTypeId,
    string ProcedureName,
    string SupervisionCategory,
    int? MinimumSurgicalRoleId,
    string? MinimumSurgicalRoleName,
    int RequiredCount
);

public record RoleResponseDto(
    int Id,
    string Name,
    string? Description,
    int HierarchyLevel,
    bool IsSystemRole,
    RoleSummaryDto? Parent,
    IReadOnlyList<PermissionDto> Permissions,
    IReadOnlyList<RoleTrainingRequirementDto> TrainingRequirements
);

public record RoleChildrenResponseDto(
    int Id,
    string Name,
    IReadOnlyList<RoleSummaryDto> Children
);

public record RoleTrainingRequirementInputDto
{
    public int? Id { get; init; }

    [Required]
    public int ProcedureTypeId { get; init; }

    public string? Category { get; init; }

    public int? MinimumSurgicalRoleId { get; init; }

    [Range(1, int.MaxValue)]
    public int RequiredCount { get; init; }
}

public record CreateRoleDto
{
    [Required]
    [MaxLength(100)]
    public required string Name { get; init; }

    [MaxLength(500)]
    public string? Description { get; init; }

    public int? ParentRoleId { get; init; }

    public IReadOnlyCollection<int> PermissionIds { get; init; } = [];

    public IReadOnlyCollection<RoleTrainingRequirementInputDto> ProcedureRequirements { get; init; } = [];
}

public record UpdateRoleDto
{
    [MaxLength(100)]
    public string? Name { get; init; }

    [MaxLength(500)]
    public string? Description { get; init; }

    public bool UpdateParentRole { get; init; }

    public int? ParentRoleId { get; init; }

    public IReadOnlyCollection<int>? PermissionIds { get; init; }

    public IReadOnlyCollection<RoleTrainingRequirementInputDto>? ProcedureRequirements { get; init; }
}

public record AssignPermissionsDto
{
    [Required]
    [MinLength(1)]
    public required IReadOnlyCollection<int> PermissionIds { get; init; }
}
