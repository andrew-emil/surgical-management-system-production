using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Audit;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.SurgicalRoles;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.SurgicalRoleServices;

public class SurgicalRoleService(IUnitOfWork unitOfWork, IAuditWriter auditWriter)
    : ISurgicalRoleService
{
    public async Task<IReadOnlyList<SurgicalRoleDto>> GetAllAsync(CancellationToken ct = default) =>
        await unitOfWork
            .Repository<SurgicalRole>()
            .Query()
            .AsNoTracking()
            .OrderBy(sr => sr.Name)
            .Select(sr => new SurgicalRoleDto(sr.Id, sr.Name, sr.Description))
            .ToListAsync(ct);

    public async Task<SurgicalRoleDto> GetByIdAsync(
        int surgicalRoleId,
        CancellationToken ct = default
    )
    {
        if (surgicalRoleId <= 0)
            throw new BadRequestException("Invalid surgical role ID");

        SurgicalRole surgicalRole = await unitOfWork
            .Repository<SurgicalRole>()
            .Query()
            .AsNoTracking()
            .FirstOrDefaultAsync(sr => sr.Id == surgicalRoleId, ct)
            ?? throw new NotFoundException("Surgical role not found");

        return MapToDto(surgicalRole);
    }

    public async Task<SurgicalRoleDto> CreateAsync(
        CreateSurgicalRoleDto dto,
        CancellationToken ct = default
    )
    {
        string name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new BadRequestException("Surgical role name is required");

        var repository = unitOfWork.Repository<SurgicalRole>();

        // name is a citext column, so this comparison is already case-insensitive in Postgres.
        bool duplicateExists = await repository.Query().AnyAsync(sr => sr.Name == name, ct);
        if (duplicateExists)
            throw new ConflictException($"A surgical role named \"{name}\" already exists");

        var surgicalRole = new SurgicalRole
        {
            Name = name,
            Description = NormaliseDescription(dto.Description),
        };

        await repository.AddAsync(surgicalRole);
        await unitOfWork.CompleteAsync();

        // Written after the save because the row's identity is what the audit row points at.
        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Insert,
                nameof(SurgicalRole),
                surgicalRole.Id.ToString(),
                NewValues: new { surgicalRole.Name, surgicalRole.Description }
            ),
            ct
        );

        return MapToDto(surgicalRole);
    }

    public async Task<SurgicalRoleDto> UpdateAsync(
        int surgicalRoleId,
        UpdateSurgicalRoleDto dto,
        CancellationToken ct = default
    )
    {
        if (surgicalRoleId <= 0)
            throw new BadRequestException("Invalid surgical role ID");

        string name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new BadRequestException("Surgical role name is required");

        var repository = unitOfWork.Repository<SurgicalRole>();
        SurgicalRole surgicalRole = await repository
            .Query()
            .FirstOrDefaultAsync(sr => sr.Id == surgicalRoleId, ct)
            ?? throw new NotFoundException("Surgical role not found");

        if (!surgicalRole.Name.Equals(name, StringComparison.OrdinalIgnoreCase))
        {
            bool duplicateExists = await repository
                .Query()
                .AnyAsync(sr => sr.Id != surgicalRoleId && sr.Name == name, ct);

            if (duplicateExists)
                throw new ConflictException($"A surgical role named \"{name}\" already exists");
        }

        var before = new { surgicalRole.Name, surgicalRole.Description };

        surgicalRole.Name = name;
        surgicalRole.Description = NormaliseDescription(dto.Description);

        repository.Update(surgicalRole);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Update,
                nameof(SurgicalRole),
                surgicalRole.Id.ToString(),
                OldValues: before,
                NewValues: new { surgicalRole.Name, surgicalRole.Description }
            ),
            ct
        );
        await unitOfWork.CompleteAsync();

        return MapToDto(surgicalRole);
    }

    public async Task DeleteAsync(int surgicalRoleId, CancellationToken ct = default)
    {
        if (surgicalRoleId <= 0)
            throw new BadRequestException("Invalid surgical role ID");

        var repository = unitOfWork.Repository<SurgicalRole>();
        SurgicalRole surgicalRole = await repository
            .Query()
            .FirstOrDefaultAsync(sr => sr.Id == surgicalRoleId, ct)
            ?? throw new NotFoundException("Surgical role not found");

        // A role that team members, participation requests, training credits or a role's minimum
        // requirement still name cannot be deleted; the reason goes back instead of a key error.
        List<string> references = [];

        int teamMembers = await unitOfWork
            .Repository<SurgeryTeamMember>()
            .Query()
            .CountAsync(tm => tm.SurgicalRoleId == surgicalRoleId, ct);
        if (teamMembers > 0)
            references.Add($"{teamMembers} surgery team member{(teamMembers == 1 ? "" : "s")}");

        int participationRequests = await unitOfWork
            .Repository<SurgeryParticipationRequest>()
            .Query()
            .CountAsync(pr => pr.RequestedSurgicalRoleId == surgicalRoleId, ct);
        if (participationRequests > 0)
            references.Add(
                $"{participationRequests} participation request{(participationRequests == 1 ? "" : "s")}"
            );

        int trainingCredits = await unitOfWork
            .Repository<SurgeryTrainingCredit>()
            .Query()
            .CountAsync(tc => tc.SurgicalRoleId == surgicalRoleId, ct);
        if (trainingCredits > 0)
            references.Add($"{trainingCredits} training credit{(trainingCredits == 1 ? "" : "s")}");

        int minimumRequirements = await unitOfWork
            .Repository<RoleTrainingRequirement>()
            .Query()
            .CountAsync(rtr => rtr.MinimumSurgicalRoleId == surgicalRoleId, ct);
        if (minimumRequirements > 0)
            references.Add(
                $"{minimumRequirements} role training requirement{(minimumRequirements == 1 ? "" : "s")}"
            );

        if (references.Count > 0)
            throw new ConflictException(
                $"Surgical role \"{surgicalRole.Name}\" is referenced by "
                    + string.Join(", ", references)
                    + " and cannot be deleted"
            );

        repository.Delete(surgicalRole);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Delete,
                nameof(SurgicalRole),
                surgicalRole.Id.ToString(),
                OldValues: new { surgicalRole.Name }
            ),
            ct
        );
        await unitOfWork.CompleteAsync();
    }

    private static string? NormaliseDescription(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        return value.Trim();
    }

    private static SurgicalRoleDto MapToDto(SurgicalRole surgicalRole) =>
        new(surgicalRole.Id, surgicalRole.Name, surgicalRole.Description);
}
