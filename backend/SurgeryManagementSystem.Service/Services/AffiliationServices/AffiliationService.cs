using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Audit;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Affiliations;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.AffiliationServices;

public class AffiliationService(IUnitOfWork unitOfWork, IAuditWriter auditWriter)
    : IAffiliationService
{
    public async Task<IReadOnlyList<AffiliationSummaryDto>> GetAllAsync(
        CancellationToken ct = default
    ) =>
        await unitOfWork
            .Repository<Affiliation>()
            .Query()
            .AsNoTracking()
            .Where(a => !a.IsDeleted)
            .OrderBy(a => a.Name)
            .Select(a => new AffiliationSummaryDto(a.Id, a.Name, a.City, a.Country, a.LogoUrl))
            .ToListAsync(ct);

    public async Task<AffiliationDetailDto> GetByIdAsync(
        int affiliationId,
        CancellationToken ct = default
    )
    {
        if (affiliationId <= 0)
            throw new BadRequestException("Invalid affiliation ID");

        // The nine response fields and the live departments, not the affiliation row plus every
        // department row including the deleted ones. InstitutionType is projected as the enum and
        // named in memory, because it is stored through a value converter.
        var row = await unitOfWork
            .Repository<Affiliation>()
            .Query()
            .AsNoTracking()
            .Where(a => a.Id == affiliationId && !a.IsDeleted)
            .Select(a => new
            {
                a.Id,
                a.Name,
                a.InstitutionType,
                a.Address,
                a.City,
                a.Country,
                a.CountryCode,
                a.LogoUrl,
                Departments = a.Departments
                    .Where(d => !d.IsDeleted)
                    .OrderBy(d => d.Name)
                    .Select(d => new AffiliationDepartmentDto(d.Id, d.Name))
                    .ToList(),
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Affiliation not found");

        return new AffiliationDetailDto(
            row.Id,
            row.Name,
            row.InstitutionType.ToString(),
            row.Address,
            row.City,
            row.Country,
            row.CountryCode,
            row.LogoUrl,
            row.Departments
        );
    }

    public async Task<AffiliationDetailDto> CreateAsync(
        CreateAffiliationDto dto,
        CancellationToken ct = default
    )
    {
        AffiliationInput input = Normalise(
            dto.Name,
            dto.InstitutionType,
            dto.Address,
            dto.City,
            dto.Country,
            dto.CountryCode,
            dto.LogoUrl
        );

        var repository = unitOfWork.Repository<Affiliation>();
        await EnsureUniqueAsync(repository, input, excludeId: null, ct);

        var affiliation = new Affiliation
        {
            Name = input.Name,
            InstitutionType = input.InstitutionType,
            Address = input.Address,
            City = input.City,
            Country = input.Country,
            CountryCode = input.CountryCode,
            LogoUrl = input.LogoUrl,
        };

        await repository.AddAsync(affiliation);
        await unitOfWork.CompleteAsync();

        // Written after the save because the row's identity is what the audit row points at.
        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Insert,
                nameof(Affiliation),
                affiliation.Id.ToString(),
                NewValues: new { affiliation.Name, Type = input.InstitutionType.ToString(), affiliation.City, affiliation.Country }
            ),
            ct
        );

        return MapToDetail(affiliation);
    }

    public async Task<AffiliationDetailDto> UpdateAsync(
        int affiliationId,
        UpdateAffiliationDto dto,
        CancellationToken ct = default
    )
    {
        if (affiliationId <= 0)
            throw new BadRequestException("Invalid affiliation ID");

        AffiliationInput input = Normalise(
            dto.Name,
            dto.InstitutionType,
            dto.Address,
            dto.City,
            dto.Country,
            dto.CountryCode,
            dto.LogoUrl
        );

        var repository = unitOfWork.Repository<Affiliation>();
        Affiliation affiliation = await LoadAsync(affiliationId, tracking: true, ct);

        await EnsureUniqueAsync(repository, input, excludeId: affiliationId, ct);

        var before = new
        {
            affiliation.Name,
            Type = affiliation.InstitutionType.ToString(),
            affiliation.City,
            affiliation.Country,
        };

        affiliation.Name = input.Name;
        affiliation.InstitutionType = input.InstitutionType;
        affiliation.Address = input.Address;
        affiliation.City = input.City;
        affiliation.Country = input.Country;
        affiliation.CountryCode = input.CountryCode;
        affiliation.LogoUrl = input.LogoUrl;

        repository.Update(affiliation);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Update,
                nameof(Affiliation),
                affiliation.Id.ToString(),
                OldValues: before,
                NewValues: new { affiliation.Name, Type = input.InstitutionType.ToString(), affiliation.City, affiliation.Country }
            ),
            ct
        );
        await unitOfWork.CompleteAsync();

        return MapToDetail(affiliation);
    }

    public async Task DeleteAsync(int affiliationId, CancellationToken ct = default)
    {
        if (affiliationId <= 0)
            throw new BadRequestException("Invalid affiliation ID");

        var repository = unitOfWork.Repository<Affiliation>();
        Affiliation affiliation = await LoadAsync(affiliationId, tracking: true, ct);

        // Soft delete, and only once nothing hangs off it: departments are owned rows, so leaving
        // them behind would point at an affiliation that no longer lists.
        int departments = await unitOfWork
            .Repository<Department>()
            .Query()
            .CountAsync(d => d.AffiliationId == affiliationId && !d.IsDeleted, ct);

        if (departments > 0)
            throw new ConflictException(
                $"Affiliation \"{affiliation.Name}\" still has {departments} department"
                    + (departments == 1 ? "" : "s")
                    + " and cannot be deleted"
            );

        affiliation.IsDeleted = true;
        affiliation.DeletedAt = DateTimeOffset.UtcNow;

        repository.Update(affiliation);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Delete,
                nameof(Affiliation),
                affiliation.Id.ToString(),
                OldValues: new { affiliation.Name, affiliation.City, affiliation.Country }
            ),
            ct
        );
        await unitOfWork.CompleteAsync();
    }

    private async Task<Affiliation> LoadAsync(int affiliationId, bool tracking, CancellationToken ct)
    {
        IQueryable<Affiliation> query = unitOfWork
            .Repository<Affiliation>()
            .Query()
            .Include(a => a.Departments);

        if (!tracking)
            query = query.AsNoTracking();

        return await query.FirstOrDefaultAsync(a => a.Id == affiliationId && !a.IsDeleted, ct)
            ?? throw new NotFoundException("Affiliation not found");
    }

    private static async Task EnsureUniqueAsync(
        Core.IRepositories.IRepository<Affiliation> repository,
        AffiliationInput input,
        int? excludeId,
        CancellationToken ct
    )
    {
        // The table's unique index is on (name, city, country), so that is the pair that clashes.
        bool duplicateExists = await repository
            .Query()
            .AnyAsync(
                a =>
                    !a.IsDeleted
                    && (excludeId == null || a.Id != excludeId)
                    && a.Name.ToLower() == input.Name.ToLower()
                    && a.City.ToLower() == input.City.ToLower()
                    && a.Country.ToLower() == input.Country.ToLower(),
                ct
            );

        if (duplicateExists)
            throw new ConflictException(
                $"An affiliation named \"{input.Name}\" already exists in {input.City}, {input.Country}"
            );
    }

    private static AffiliationInput Normalise(
        string name,
        string institutionType,
        string address,
        string city,
        string country,
        string? countryCode,
        string? logoUrl
    )
    {
        string trimmedName = name.Trim();
        if (string.IsNullOrWhiteSpace(trimmedName))
            throw new BadRequestException("Affiliation name is required");

        string trimmedAddress = address.Trim();
        if (string.IsNullOrWhiteSpace(trimmedAddress))
            throw new BadRequestException("Affiliation address is required");

        string trimmedCity = city.Trim();
        if (string.IsNullOrWhiteSpace(trimmedCity))
            throw new BadRequestException("Affiliation city is required");

        string trimmedCountry = country.Trim();
        if (string.IsNullOrWhiteSpace(trimmedCountry))
            throw new BadRequestException("Affiliation country is required");

        InstitutionType type = ParseInstitutionType(institutionType);

        string? code = null;
        if (!string.IsNullOrWhiteSpace(countryCode))
        {
            code = countryCode.Trim().ToUpperInvariant();
            if (code.Length != 2)
                throw new BadRequestException("Country code must be two letters");
        }

        return new AffiliationInput(
            trimmedName,
            type,
            trimmedAddress,
            trimmedCity,
            trimmedCountry,
            code,
            string.IsNullOrWhiteSpace(logoUrl) ? null : logoUrl.Trim()
        );
    }

    private static InstitutionType ParseInstitutionType(string value)
    {
        if (
            Enum.TryParse(value?.Trim(), ignoreCase: true, out InstitutionType institutionType)
            && Enum.IsDefined(institutionType)
        )
            return institutionType;

        string allowed = string.Join(", ", Enum.GetNames<InstitutionType>());
        throw new BadRequestException(
            $"Institution type \"{value}\" is not valid. Allowed values: {allowed}"
        );
    }

    private static AffiliationDetailDto MapToDetail(Affiliation affiliation) =>
        new(
            affiliation.Id,
            affiliation.Name,
            affiliation.InstitutionType.ToString(),
            affiliation.Address,
            affiliation.City,
            affiliation.Country,
            affiliation.CountryCode,
            affiliation.LogoUrl,
            (affiliation.Departments ?? [])
                .Where(d => !d.IsDeleted)
                .OrderBy(d => d.Name)
                .Select(d => new AffiliationDepartmentDto(d.Id, d.Name))
                .ToList()
        );

    private sealed record AffiliationInput(
        string Name,
        InstitutionType InstitutionType,
        string Address,
        string City,
        string Country,
        string? CountryCode,
        string? LogoUrl
    );
}
