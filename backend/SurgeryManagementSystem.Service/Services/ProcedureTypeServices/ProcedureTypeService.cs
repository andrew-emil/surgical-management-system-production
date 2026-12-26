using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Audit;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.ProcedureTypes;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.ProcedureTypeServices;

public class ProcedureTypeService(IUnitOfWork unitOfWork, IAuditWriter auditWriter)
    : IProcedureTypeService
{
    public async Task<IReadOnlyList<ProcedureTypeDto>> GetAllAsync(CancellationToken ct = default)
    {
        // Four columns, not the entity: the DTO carries no timestamps. SupervisionCategory is
        // projected as the enum and turned into its name in memory, because EF cannot translate
        // ToString() over a value-converted property.
        var rows = await unitOfWork
            .Repository<ProcedureType>()
            .Query()
            .AsNoTracking()
            .OrderBy(pt => pt.Name)
            .ThenBy(pt => pt.SupervisionCategory)
            .Select(pt => new
            {
                pt.Id,
                pt.Name,
                pt.SupervisionCategory,
                pt.StandardCptCode,
            })
            .ToListAsync(ct);

        return rows
            .Select(pt => new ProcedureTypeDto(
                pt.Id,
                pt.Name,
                pt.SupervisionCategory.ToString(),
                pt.StandardCptCode
            ))
            .ToList();
    }

    public async Task<ProcedureTypeDto> GetByIdAsync(
        int procedureTypeId,
        CancellationToken ct = default
    )
    {
        if (procedureTypeId <= 0)
            throw new BadRequestException("Invalid procedure type ID");

        var row = await unitOfWork
            .Repository<ProcedureType>()
            .Query()
            .AsNoTracking()
            .Where(pt => pt.Id == procedureTypeId)
            .Select(pt => new
            {
                pt.Id,
                pt.Name,
                pt.SupervisionCategory,
                pt.StandardCptCode,
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Procedure type not found");

        return new ProcedureTypeDto(
            row.Id,
            row.Name,
            row.SupervisionCategory.ToString(),
            row.StandardCptCode
        );
    }

    public async Task<ProcedureTypeDto> CreateAsync(
        CreateProcedureTypeDto dto,
        CancellationToken ct = default
    )
    {
        string name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new BadRequestException("Procedure type name is required");

        SupervisionCategory category = ParseCategory(dto.SupervisionCategory);
        string? cptCode = NormaliseCptCode(dto.StandardCptCode);

        var repository = unitOfWork.Repository<ProcedureType>();
        bool duplicateExists = await repository
            .Query()
            .AnyAsync(
                pt => pt.Name.ToLower() == name.ToLower() && pt.SupervisionCategory == category,
                ct
            );

        if (duplicateExists)
            throw new ConflictException(
                $"A procedure type named \"{name}\" already exists in the {category} category"
            );

        var procedureType = new ProcedureType
        {
            Name = name,
            SupervisionCategory = category,
            StandardCptCode = cptCode,
        };

        await repository.AddAsync(procedureType);
        await unitOfWork.CompleteAsync();

        // Written after the save because the row's identity is what the audit row points at.
        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Insert,
                nameof(ProcedureType),
                procedureType.Id.ToString(),
                NewValues: new { procedureType.Name, Category = category.ToString(), procedureType.StandardCptCode }
            ),
            ct
        );

        return MapToDto(procedureType);
    }

    public async Task<ProcedureTypeDto> UpdateAsync(
        int procedureTypeId,
        UpdateProcedureTypeDto dto,
        CancellationToken ct = default
    )
    {
        if (procedureTypeId <= 0)
            throw new BadRequestException("Invalid procedure type ID");

        string name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new BadRequestException("Procedure type name is required");

        SupervisionCategory category = ParseCategory(dto.SupervisionCategory);
        string? cptCode = NormaliseCptCode(dto.StandardCptCode);

        var repository = unitOfWork.Repository<ProcedureType>();
        ProcedureType procedureType = await repository
            .Query()
            .FirstOrDefaultAsync(pt => pt.Id == procedureTypeId, ct)
            ?? throw new NotFoundException("Procedure type not found");

        bool nameChanged = !procedureType.Name.Equals(name, StringComparison.Ordinal);
        bool categoryChanged = procedureType.SupervisionCategory != category;

        if (nameChanged || categoryChanged)
        {
            bool duplicateExists = await repository
                .Query()
                .AnyAsync(
                    pt =>
                        pt.Id != procedureTypeId
                        && pt.Name.ToLower() == name.ToLower()
                        && pt.SupervisionCategory == category,
                    ct
                );

            if (duplicateExists)
                throw new ConflictException(
                    $"A procedure type named \"{name}\" already exists in the {category} category"
                );
        }

        var before = new
        {
            procedureType.Name,
            Category = procedureType.SupervisionCategory.ToString(),
            procedureType.StandardCptCode,
        };

        procedureType.Name = name;
        procedureType.SupervisionCategory = category;
        procedureType.StandardCptCode = cptCode;

        repository.Update(procedureType);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Update,
                nameof(ProcedureType),
                procedureType.Id.ToString(),
                OldValues: before,
                NewValues: new { procedureType.Name, Category = category.ToString(), procedureType.StandardCptCode }
            ),
            ct
        );
        await unitOfWork.CompleteAsync();

        return MapToDto(procedureType);
    }

    public async Task DeleteAsync(int procedureTypeId, CancellationToken ct = default)
    {
        if (procedureTypeId <= 0)
            throw new BadRequestException("Invalid procedure type ID");

        var repository = unitOfWork.Repository<ProcedureType>();
        ProcedureType procedureType = await repository
            .Query()
            .FirstOrDefaultAsync(pt => pt.Id == procedureTypeId, ct)
            ?? throw new NotFoundException("Procedure type not found");

        // Deleting a type that is still referenced would leave a surgery, a training requirement or
        // a trainee's progress pointing at nothing, so it is refused with the reason instead of
        // surfacing as a foreign-key error.
        List<string> references = [];

        int surgeries = await unitOfWork
            .Repository<Surgery>()
            .Query()
            .CountAsync(s => s.ProcedureTypeId == procedureTypeId, ct);
        if (surgeries > 0)
            references.Add($"{surgeries} surger{(surgeries == 1 ? "y" : "ies")}");

        int requirements = await unitOfWork
            .Repository<RoleTrainingRequirement>()
            .Query()
            .CountAsync(r => r.ProcedureTypeId == procedureTypeId, ct);
        if (requirements > 0)
            references.Add(
                $"{requirements} role training requirement{(requirements == 1 ? "" : "s")}"
            );

        int progressRecords = await unitOfWork
            .Repository<UserProcedureProgress>()
            .Query()
            .CountAsync(p => p.ProcedureTypeId == procedureTypeId, ct);
        if (progressRecords > 0)
            references.Add($"{progressRecords} trainee progress record{(progressRecords == 1 ? "" : "s")}");

        int trainingCredits = await unitOfWork
            .Repository<SurgeryTrainingCredit>()
            .Query()
            .CountAsync(c => c.ProcedureTypeId == procedureTypeId, ct);
        if (trainingCredits > 0)
            references.Add($"{trainingCredits} training credit{(trainingCredits == 1 ? "" : "s")}");

        if (references.Count > 0)
            throw new ConflictException(
                $"Procedure type \"{procedureType.Name}\" is referenced by "
                    + string.Join(", ", references)
                    + " and cannot be deleted"
            );

        repository.Delete(procedureType);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Delete,
                nameof(ProcedureType),
                procedureType.Id.ToString(),
                OldValues: new { procedureType.Name, Category = procedureType.SupervisionCategory.ToString() }
            ),
            ct
        );
        await unitOfWork.CompleteAsync();
    }

    private static SupervisionCategory ParseCategory(string value)
    {
        if (
            Enum.TryParse(value?.Trim(), ignoreCase: true, out SupervisionCategory category)
            && Enum.IsDefined(category)
        )
            return category;

        string allowed = string.Join(", ", Enum.GetNames<SupervisionCategory>());
        throw new BadRequestException(
            $"Supervision category \"{value}\" is not valid. Allowed values: {allowed}"
        );
    }

    private static string? NormaliseCptCode(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        return value.Trim();
    }

    private static ProcedureTypeDto MapToDto(ProcedureType procedureType) =>
        new(
            procedureType.Id,
            procedureType.Name,
            procedureType.SupervisionCategory.ToString(),
            procedureType.StandardCptCode
        );
}
