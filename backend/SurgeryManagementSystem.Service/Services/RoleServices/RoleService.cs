using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Roles;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.RoleServices;

public class RoleService(IUnitOfWork unitOfWork) : IRoleService
{
    public async Task<IReadOnlyList<RoleResponseDto>> GetAllRolesAsync(CancellationToken ct = default)
    {
        var rows = await BuildRoleProjection()
            .Where(r => r.Name.ToLower() != "admin")
            .OrderBy(r => r.Id)
            .ToListAsync(ct);

        return rows.Select(MapProjectedRole).ToList();
    }

    public async Task<RoleResponseDto> GetRoleByIdAsync(int roleId, CancellationToken ct = default)
    {
        if (roleId <= 0)
            throw new BadRequestException("Invalid role ID");

        var row = await BuildRoleProjection().FirstOrDefaultAsync(r => r.Id == roleId, ct)
            ?? throw new NotFoundException("Role not found");

        return MapProjectedRole(row);
    }

    public async Task<RoleChildrenResponseDto> GetRoleChildrenAsync(
        int roleId,
        CancellationToken ct = default
    )
    {
        if (roleId <= 0)
            throw new BadRequestException("Invalid role ID");

        var role = await unitOfWork
            .Repository<Role>()
            .Query()
            .AsNoTracking()
            .Where(r => r.Id == roleId)
            .Select(r => new
            {
                r.Id,
                r.Name,
                Children = r.ChildRoles
                    .OrderBy(c => c.Id)
                    .Select(c => new RoleSummaryDto(c.Id, c.Name, c.HierarchyLevel))
                    .ToList(),
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Role not found");

        return new RoleChildrenResponseDto(role.Id, role.Name, role.Children);
    }

    public async Task<IReadOnlyList<PermissionDto>> GetAllPermissionsAsync(
        CancellationToken ct = default
    )
    {
        return await unitOfWork
            .Repository<Permission>()
            .Query()
            .AsNoTracking()
            .Where(p =>
                p.Code != "admin.dashboard.view"
                && p.DisplayName.ToLower() != "access admin dashboard"
            )
            .OrderBy(p => p.Module)
            .ThenBy(p => p.Id)
            .Select(p => new PermissionDto(p.Id, p.Code, p.DisplayName, p.Module))
            .ToListAsync(ct);
    }

    public async Task<RoleResponseDto> CreateRoleAsync(
        CreateRoleDto dto,
        CancellationToken ct = default
    )
    {
        string trimmedName = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(trimmedName))
            throw new BadRequestException("Role name is required");

        var roleRepo = unitOfWork.Repository<Role>();
        bool nameExists = await roleRepo
            .Query()
            .AnyAsync(r => r.Name.ToLower() == trimmedName.ToLower(), ct);

        if (nameExists)
            throw new ConflictException("Role already exists");

        int hierarchyLevel = 0;
        if (dto.ParentRoleId is int parentId)
        {
            if (parentId <= 0)
                throw new BadRequestException("Invalid parent role ID");

            Role parentRole = await roleRepo
                .Query()
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == parentId, ct)
                ?? throw new NotFoundException($"Parent role {parentId} not found");

            hierarchyLevel = parentRole.HierarchyLevel + 1;
        }

        List<int> uniquePermissionIds = dto.PermissionIds.Distinct().ToList();
        await ValidatePermissionsExistAsync(uniquePermissionIds, ct);

        List<RoleTrainingRequirementInputDto> requirements = dto.ProcedureRequirements.ToList();
        await ValidateRequirementsAsync(requirements, ct);

        var utcNow = DateTimeOffset.UtcNow;
        var newRole = new Role
        {
            Name = trimmedName,
            Description = dto.Description?.Trim(),
            ParentRoleId = dto.ParentRoleId,
            HierarchyLevel = hierarchyLevel,
            RolePermissions = uniquePermissionIds
                .Select(pid => new RolePermission { PermissionId = pid, GrantedAt = utcNow })
                .ToList(),
            TrainingRequirements = requirements
                .Select(req => new RoleTrainingRequirement
                {
                    ProcedureTypeId = req.ProcedureTypeId,
                    MinimumSurgicalRoleId = req.MinimumSurgicalRoleId,
                    RequiredCount = req.RequiredCount,
                })
                .ToList(),
        };

        await roleRepo.AddAsync(newRole);
        await unitOfWork.CompleteAsync();

        return await GetRoleByIdAsync(newRole.Id, ct);
    }

    public async Task<RoleResponseDto> UpdateRoleAsync(
        int roleId,
        UpdateRoleDto dto,
        CancellationToken ct = default
    )
    {
        if (roleId <= 0)
            throw new BadRequestException("Invalid role ID");

        var roleRepo = unitOfWork.Repository<Role>();
        Role role = await roleRepo
            .Query()
            .Include(r => r.RolePermissions)
            .Include(r => r.TrainingRequirements)
            .FirstOrDefaultAsync(r => r.Id == roleId, ct)
            ?? throw new NotFoundException("Role not found");

        if (dto.Name is not null)
        {
            string trimmedName = dto.Name.Trim();
            if (string.IsNullOrWhiteSpace(trimmedName))
                throw new BadRequestException("Role name cannot be empty");

            if (!trimmedName.Equals(role.Name, StringComparison.OrdinalIgnoreCase))
            {
                bool nameExists = await roleRepo
                    .Query()
                    .AnyAsync(
                        r => r.Id != roleId && r.Name.ToLower() == trimmedName.ToLower(),
                        ct
                    );

                if (nameExists)
                    throw new ConflictException("Role name already exists");

                role.Name = trimmedName;
            }
        }

        if (dto.Description is not null)
            role.Description = dto.Description.Trim();

        if (dto.UpdateParentRole)
        {
            if (dto.ParentRoleId is null)
            {
                role.ParentRoleId = null;
                role.HierarchyLevel = 0;
            }
            else
            {
                int parentId = dto.ParentRoleId.Value;
                if (parentId <= 0)
                    throw new BadRequestException("Invalid parent role ID");
                if (parentId == roleId)
                    throw new BadRequestException("A role cannot be its own parent");

                Role parentRole = await roleRepo
                    .Query()
                    .AsNoTracking()
                    .FirstOrDefaultAsync(r => r.Id == parentId, ct)
                    ?? throw new NotFoundException($"Parent role {parentId} not found");

                await EnsureNoHierarchyCycleAsync(roleId, parentRole, ct);

                role.ParentRoleId = parentRole.Id;
                role.HierarchyLevel = parentRole.HierarchyLevel + 1;
            }
        }

        if (dto.PermissionIds is not null)
            await SyncPermissionsAsync(role, dto.PermissionIds, ct);

        if (dto.ProcedureRequirements is not null)
            await SyncRequirementsAsync(role, dto.ProcedureRequirements.ToList(), ct);

        await unitOfWork.CompleteAsync();

        return await GetRoleByIdAsync(role.Id, ct);
    }

    public async Task DeleteRoleAsync(int roleId, CancellationToken ct = default)
    {
        if (roleId <= 0)
            throw new BadRequestException("Invalid role ID");

        var roleRepo = unitOfWork.Repository<Role>();
        Role role = await roleRepo
            .Query()
            .Include(r => r.ChildRoles)
            .FirstOrDefaultAsync(r => r.Id == roleId, ct)
            ?? throw new NotFoundException("Role not found");

        if (role.IsSystemRole)
            throw new BadRequestException("System roles cannot be deleted");

        List<User> assignedUsers = await unitOfWork
            .Repository<User>()
            .Query()
            .Where(u => u.RoleId == roleId)
            .ToListAsync(ct);

        foreach (User user in assignedUsers)
        {
            user.RoleId = null;
            if (!user.IsDeleted)
                user.TokenVersion++;
        }

        foreach (Role child in role.ChildRoles)
        {
            child.ParentRoleId = null;
            child.HierarchyLevel = 0;
        }

        roleRepo.Delete(role);
        await unitOfWork.CompleteAsync();
    }

    public async Task AssignPermissionsAsync(
        int roleId,
        IReadOnlyCollection<int> permissionIds,
        CancellationToken ct = default
    )
    {
        if (roleId <= 0)
            throw new BadRequestException("Invalid role ID");

        if (permissionIds is null || permissionIds.Count == 0)
            throw new BadRequestException("At least one permission is required");

        Role role = await unitOfWork
            .Repository<Role>()
            .Query()
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Id == roleId, ct)
            ?? throw new NotFoundException("Role not found");

        await SyncPermissionsAsync(role, permissionIds, ct);
        await unitOfWork.CompleteAsync();
    }

    /// <summary>
    /// The role list as the response needs it: six columns of the role, three of its parent, four
    /// per permission and six per training requirement. The entity graph version loaded every
    /// column of Role, Permission, ProcedureType and SurgicalRole to build the same DTO.
    /// </summary>
    private IQueryable<ProjectedRole> BuildRoleProjection() =>
        unitOfWork
            .Repository<Role>()
            .Query()
            .AsNoTracking()
            .Select(r => new ProjectedRole
            {
                Id = r.Id,
                Name = r.Name,
                Description = r.Description,
                HierarchyLevel = r.HierarchyLevel,
                IsSystemRole = r.IsSystemRole,
                Parent = r.ParentRole == null
                    ? null
                    : new ProjectedRoleSummary
                    {
                        Id = r.ParentRole.Id,
                        Name = r.ParentRole.Name,
                        HierarchyLevel = r.ParentRole.HierarchyLevel,
                    },
                Permissions = r.RolePermissions
                    .OrderBy(rp => rp.PermissionId)
                    .Select(rp => new ProjectedPermission
                    {
                        Id = rp.Permission.Id,
                        Code = rp.Permission.Code,
                        DisplayName = rp.Permission.DisplayName,
                        Module = rp.Permission.Module,
                    })
                    .ToList(),
                Requirements = r.TrainingRequirements
                    .OrderBy(tr => tr.ProcedureTypeId)
                    .Select(tr => new ProjectedRequirement
                    {
                        Id = tr.Id,
                        ProcedureTypeId = tr.ProcedureTypeId,
                        ProcedureName = tr.ProcedureType.Name,
                        // Projected as the enum: EF cannot translate ToString() over the value
                        // converter, so the name is taken below.
                        SupervisionCategory = tr.ProcedureType.SupervisionCategory,
                        MinimumSurgicalRoleId = tr.MinimumSurgicalRoleId,
                        MinimumSurgicalRoleName =
                            tr.MinimumSurgicalRole == null ? null : tr.MinimumSurgicalRole.Name,
                        RequiredCount = tr.RequiredCount,
                    })
                    .ToList(),
            });

    private static RoleResponseDto MapProjectedRole(ProjectedRole role) =>
        new(
            role.Id,
            role.Name,
            role.Description,
            role.HierarchyLevel,
            role.IsSystemRole,
            role.Parent is null
                ? null
                : new RoleSummaryDto(role.Parent.Id, role.Parent.Name, role.Parent.HierarchyLevel),
            role.Permissions
                .Select(p => new PermissionDto(p.Id, p.Code, p.DisplayName, p.Module))
                .ToList(),
            role.Requirements
                .Select(tr => new RoleTrainingRequirementDto(
                    tr.Id,
                    tr.ProcedureTypeId,
                    tr.ProcedureName,
                    tr.SupervisionCategory.ToString(),
                    tr.MinimumSurgicalRoleId,
                    tr.MinimumSurgicalRoleName,
                    tr.RequiredCount
                ))
                .ToList()
        );

    private IQueryable<Role> BuildRoleDetailsQuery() =>
        unitOfWork
            .Repository<Role>()
            .Query()
            .AsNoTracking()
            .Include(r => r.ParentRole)
            .Include(r => r.RolePermissions)
                .ThenInclude(rp => rp.Permission)
            .Include(r => r.TrainingRequirements)
                .ThenInclude(tr => tr.ProcedureType)
            .Include(r => r.TrainingRequirements)
                .ThenInclude(tr => tr.MinimumSurgicalRole);

    private async Task ValidatePermissionsExistAsync(
        IReadOnlyCollection<int> uniquePermissionIds,
        CancellationToken ct
    )
    {
        if (uniquePermissionIds.Count == 0)
            return;

        List<int> foundIds = await unitOfWork
            .Repository<Permission>()
            .Query()
            .AsNoTracking()
            .Where(p => uniquePermissionIds.Contains(p.Id))
            .Select(p => p.Id)
            .ToListAsync(ct);

        if (foundIds.Count != uniquePermissionIds.Count)
        {
            List<int> missingIds = uniquePermissionIds.Except(foundIds).ToList();
            throw new NotFoundException($"Permissions not found: {string.Join(", ", missingIds)}");
        }
    }

    private async Task ValidateRequirementsAsync(
        IReadOnlyCollection<RoleTrainingRequirementInputDto> requirements,
        CancellationToken ct
    )
    {
        if (requirements.Count == 0)
            return;

        HashSet<int> seenProcedureIds = [];
        foreach (RoleTrainingRequirementInputDto req in requirements)
        {
            if (req.RequiredCount <= 0)
                throw new BadRequestException("RequiredCount must be greater than 0");

            if (!seenProcedureIds.Add(req.ProcedureTypeId))
            {
                throw new BadRequestException(
                    $"Duplicate requirement for procedure type {req.ProcedureTypeId}"
                );
            }
        }

        List<int> procedureIds = seenProcedureIds.ToList();
        Dictionary<int, ProcedureType> proceduresById = await unitOfWork
            .Repository<ProcedureType>()
            .Query()
            .AsNoTracking()
            .Where(pt => procedureIds.Contains(pt.Id))
            .ToDictionaryAsync(pt => pt.Id, ct);

        foreach (RoleTrainingRequirementInputDto req in requirements)
        {
            if (!proceduresById.TryGetValue(req.ProcedureTypeId, out ProcedureType? procedure))
                throw new NotFoundException($"Procedure type {req.ProcedureTypeId} not found");

            if (!string.IsNullOrWhiteSpace(req.Category))
            {
                if (
                    !Enum.TryParse<SupervisionCategory>(
                        req.Category.Trim(),
                        ignoreCase: true,
                        out SupervisionCategory parsedCategory
                    ) || parsedCategory != procedure.SupervisionCategory
                )
                {
                    throw new BadRequestException(
                        $"Category mismatch for {procedure.Name}: expected {procedure.SupervisionCategory}, got {req.Category}"
                    );
                }
            }
        }

        List<int> surgicalRoleIds = requirements
            .Where(r => r.MinimumSurgicalRoleId.HasValue)
            .Select(r => r.MinimumSurgicalRoleId!.Value)
            .Distinct()
            .ToList();

        if (surgicalRoleIds.Count > 0)
        {
            List<int> foundSurgicalRoleIds = await unitOfWork
                .Repository<SurgicalRole>()
                .Query()
                .AsNoTracking()
                .Where(sr => surgicalRoleIds.Contains(sr.Id))
                .Select(sr => sr.Id)
                .ToListAsync(ct);

            if (foundSurgicalRoleIds.Count != surgicalRoleIds.Count)
            {
                List<int> missing = surgicalRoleIds.Except(foundSurgicalRoleIds).ToList();
                throw new NotFoundException(
                    $"Surgical roles not found: {string.Join(", ", missing)}"
                );
            }
        }
    }

    private async Task EnsureNoHierarchyCycleAsync(
        int roleId,
        Role initialParent,
        CancellationToken ct
    )
    {
        HashSet<int> visited = [roleId, initialParent.Id];
        int? currentParentId = initialParent.ParentRoleId;
        var roleRepo = unitOfWork.Repository<Role>();

        while (currentParentId is int nextId)
        {
            if (!visited.Add(nextId))
                throw new BadRequestException("Circular role hierarchy is not allowed");

            currentParentId = await roleRepo
                .Query()
                .AsNoTracking()
                .Where(r => r.Id == nextId)
                .Select(r => r.ParentRoleId)
                .FirstOrDefaultAsync(ct);
        }
    }

    private async Task SyncPermissionsAsync(
        Role role,
        IEnumerable<int> permissionIds,
        CancellationToken ct
    )
    {
        List<int> uniqueIds = permissionIds.Distinct().ToList();
        await ValidatePermissionsExistAsync(uniqueIds, ct);

        HashSet<int> targetSet = uniqueIds.ToHashSet();
        List<RolePermission> toRemove = role.RolePermissions
            .Where(rp => !targetSet.Contains(rp.PermissionId))
            .ToList();

        HashSet<int> existingIds = role.RolePermissions.Select(rp => rp.PermissionId).ToHashSet();
        var utcNow = DateTimeOffset.UtcNow;
        List<RolePermission> toAdd = uniqueIds
            .Where(id => !existingIds.Contains(id))
            .Select(id => new RolePermission
            {
                RoleId = role.Id,
                PermissionId = id,
                GrantedAt = utcNow,
            })
            .ToList();

        if (toRemove.Count == 0 && toAdd.Count == 0)
            return;

        foreach (RolePermission rp in toRemove)
            role.RolePermissions.Remove(rp);

        foreach (RolePermission rp in toAdd)
            role.RolePermissions.Add(rp);

        List<User> affectedUsers = await unitOfWork
            .Repository<User>()
            .Query()
            .Where(u => u.RoleId == role.Id && !u.IsDeleted)
            .ToListAsync(ct);

        foreach (User user in affectedUsers)
            user.TokenVersion++;
    }

    private async Task SyncRequirementsAsync(
        Role role,
        IReadOnlyCollection<RoleTrainingRequirementInputDto> requirements,
        CancellationToken ct
    )
    {
        await ValidateRequirementsAsync(requirements, ct);

        HashSet<int> targetProcedureIds = requirements.Select(r => r.ProcedureTypeId).ToHashSet();

        List<RoleTrainingRequirement> toRemove = role.TrainingRequirements
            .Where(tr => !targetProcedureIds.Contains(tr.ProcedureTypeId))
            .ToList();

        foreach (RoleTrainingRequirement item in toRemove)
            role.TrainingRequirements.Remove(item);

        foreach (RoleTrainingRequirementInputDto req in requirements)
        {
            RoleTrainingRequirement? existing = role.TrainingRequirements.FirstOrDefault(tr =>
                (req.Id.HasValue && tr.Id == req.Id.Value)
                || tr.ProcedureTypeId == req.ProcedureTypeId
            );

            if (existing is not null)
            {
                existing.RequiredCount = req.RequiredCount;
                existing.MinimumSurgicalRoleId = req.MinimumSurgicalRoleId;
            }
            else
            {
                role.TrainingRequirements.Add(
                    new RoleTrainingRequirement
                    {
                        RoleId = role.Id,
                        ProcedureTypeId = req.ProcedureTypeId,
                        MinimumSurgicalRoleId = req.MinimumSurgicalRoleId,
                        RequiredCount = req.RequiredCount,
                    }
                );
            }
        }
    }

    private static RoleResponseDto MapToRoleResponse(Role role) =>
        new(
            role.Id,
            role.Name,
            role.Description,
            role.HierarchyLevel,
            role.IsSystemRole,
            role.ParentRole is null
                ? null
                : new RoleSummaryDto(
                    role.ParentRole.Id,
                    role.ParentRole.Name,
                    role.ParentRole.HierarchyLevel
                ),
            role.RolePermissions
                .OrderBy(rp => rp.PermissionId)
                .Select(rp => new PermissionDto(
                    rp.Permission.Id,
                    rp.Permission.Code,
                    rp.Permission.DisplayName,
                    rp.Permission.Module
                ))
                .ToList(),
            role.TrainingRequirements
                .OrderBy(tr => tr.ProcedureTypeId)
                .Select(tr => new RoleTrainingRequirementDto(
                    tr.Id,
                    tr.ProcedureTypeId,
                    tr.ProcedureType.Name,
                    tr.ProcedureType.SupervisionCategory.ToString(),
                    tr.MinimumSurgicalRoleId,
                    tr.MinimumSurgicalRole?.Name,
                    tr.RequiredCount
                ))
                .ToList()
        );
}

/// <summary>What the role list query materialises: only the fields RoleResponseDto exposes.</summary>
internal sealed class ProjectedRole
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public int HierarchyLevel { get; init; }
    public bool IsSystemRole { get; init; }
    public ProjectedRoleSummary? Parent { get; init; }
    public List<ProjectedPermission> Permissions { get; init; } = [];
    public List<ProjectedRequirement> Requirements { get; init; } = [];
}

internal sealed class ProjectedRoleSummary
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public int HierarchyLevel { get; init; }
}

internal sealed class ProjectedPermission
{
    public int Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string Module { get; init; } = string.Empty;
}

internal sealed class ProjectedRequirement
{
    public int Id { get; init; }
    public int ProcedureTypeId { get; init; }
    public string ProcedureName { get; init; } = string.Empty;
    public SurgeryManagementSystem.Core.Enums.SupervisionCategory SupervisionCategory { get; init; }
    public int? MinimumSurgicalRoleId { get; init; }
    public string? MinimumSurgicalRoleName { get; init; }
    public int RequiredCount { get; init; }
}
