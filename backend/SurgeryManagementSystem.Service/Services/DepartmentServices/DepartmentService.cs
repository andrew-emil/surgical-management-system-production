using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Departments;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.DepartmentServices;

public class DepartmentService(IUnitOfWork unitOfWork) : IDepartmentService
{
    public async Task<IReadOnlyList<DepartmentResponseDto>> GetDepartmentsByAffiliationAsync(
        int affiliationId,
        CancellationToken ct = default
    )
    {
        if (affiliationId <= 0)
            throw new BadRequestException("Invalid affiliation ID");

        bool affiliationExists = await unitOfWork
            .Repository<Affiliation>()
            .Query()
            .AsNoTracking()
            .AnyAsync(a => a.Id == affiliationId && !a.IsDeleted, ct);

        if (!affiliationExists)
            throw new NotFoundException("Affiliation not found");

        // The seven columns the response carries, instead of the department row joined to the whole
        // affiliation row.
        var rows = await unitOfWork
            .Repository<Department>()
            .Query()
            .AsNoTracking()
            .Where(d => d.AffiliationId == affiliationId && !d.IsDeleted)
            .OrderBy(d => d.Name)
            .Select(d => new
            {
                d.Id,
                d.Name,
                d.AffiliationId,
                AffiliationName = d.Affiliation.Name,
                AffiliationCity = d.Affiliation.City,
                AffiliationCountry = d.Affiliation.Country,
                AffiliationLogoUrl = d.Affiliation.LogoUrl,
                AffiliationIsDeleted = d.Affiliation.IsDeleted,
            })
            .ToListAsync(ct);

        return rows
            .Select(d => new DepartmentResponseDto(
                d.Id,
                d.Name,
                d.AffiliationId,
                d.AffiliationIsDeleted
                    ? null
                    : new DepartmentAffiliationDto(
                        d.AffiliationId,
                        d.AffiliationName,
                        d.AffiliationCity,
                        d.AffiliationCountry,
                        d.AffiliationLogoUrl
                    )
            ))
            .ToList();
    }

    public async Task<DepartmentResponseDto> GetDepartmentByIdAsync(
        int departmentId,
        CancellationToken ct = default
    )
    {
        if (departmentId <= 0)
            throw new BadRequestException("Invalid department ID");

        var row = await unitOfWork
            .Repository<Department>()
            .Query()
            .AsNoTracking()
            .Where(d => d.Id == departmentId && !d.IsDeleted)
            .Select(d => new
            {
                d.Id,
                d.Name,
                d.AffiliationId,
                AffiliationName = d.Affiliation.Name,
                AffiliationCity = d.Affiliation.City,
                AffiliationCountry = d.Affiliation.Country,
                AffiliationLogoUrl = d.Affiliation.LogoUrl,
                AffiliationIsDeleted = d.Affiliation.IsDeleted,
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Department not found");

        return new DepartmentResponseDto(
            row.Id,
            row.Name,
            row.AffiliationId,
            row.AffiliationIsDeleted
                ? null
                : new DepartmentAffiliationDto(
                    row.AffiliationId,
                    row.AffiliationName,
                    row.AffiliationCity,
                    row.AffiliationCountry,
                    row.AffiliationLogoUrl
                )
        );
    }

    public async Task<IReadOnlyList<DepartmentDoctorDto>> GetDepartmentDoctorsAsync(
        int departmentId,
        CancellationToken ct = default
    )
    {
        if (departmentId <= 0)
            throw new BadRequestException("Invalid department ID");

        bool departmentExists = await unitOfWork
            .Repository<Department>()
            .Query()
            .AsNoTracking()
            .AnyAsync(d => d.Id == departmentId && !d.IsDeleted, ct);

        if (!departmentExists)
            throw new NotFoundException("Department not found");

        return await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => u.DepartmentId == departmentId && !u.IsDeleted)
            .OrderBy(u => u.FirstName)
            .ThenBy(u => u.LastName)
            .Select(u => new DepartmentDoctorDto(
                u.Id,
                u.FirstName,
                u.LastName,
                $"{u.FirstName} {u.LastName}".Trim(),
                u.Email,
                u.PhoneNumber,
                u.AvatarUrl,
                u.Role != null ? u.Role.Name : "Unknown"
            ))
            .ToListAsync(ct);
    }

    public async Task<DepartmentResponseDto> CreateDepartmentAsync(
        CreateDepartmentDto dto,
        CancellationToken ct = default
    )
    {
        string trimmedName = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(trimmedName))
            throw new BadRequestException("Department name is required");

        if (dto.AffiliationId <= 0)
            throw new BadRequestException("Invalid affiliation ID");

        Affiliation affiliation = await unitOfWork
            .Repository<Affiliation>()
            .Query()
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == dto.AffiliationId && !a.IsDeleted, ct)
            ?? throw new NotFoundException("Affiliation not found");

        var departmentRepo = unitOfWork.Repository<Department>();
        bool duplicateExists = await departmentRepo
            .Query()
            .AnyAsync(
                d =>
                    !d.IsDeleted
                    && d.AffiliationId == dto.AffiliationId
                    && d.Name.ToLower() == trimmedName.ToLower(),
                ct
            );

        if (duplicateExists)
            throw new ConflictException("Department already exists in this affiliation");

        var department = new Department
        {
            Name = trimmedName,
            AffiliationId = dto.AffiliationId,
        };

        await departmentRepo.AddAsync(department);
        await unitOfWork.CompleteAsync();

        department.Affiliation = affiliation;
        return MapToResponse(department);
    }

    public async Task<DepartmentResponseDto> UpdateDepartmentAsync(
        int departmentId,
        UpdateDepartmentDto dto,
        CancellationToken ct = default
    )
    {
        if (departmentId <= 0)
            throw new BadRequestException("Invalid department ID");

        string trimmedName = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(trimmedName))
            throw new BadRequestException("Department name is required");

        var departmentRepo = unitOfWork.Repository<Department>();
        Department department = await departmentRepo
            .Query()
            .Include(d => d.Affiliation)
            .FirstOrDefaultAsync(d => d.Id == departmentId && !d.IsDeleted, ct)
            ?? throw new NotFoundException("Department not found");

        if (!trimmedName.Equals(department.Name, StringComparison.OrdinalIgnoreCase))
        {
            bool duplicateExists = await departmentRepo
                .Query()
                .AnyAsync(
                    d =>
                        !d.IsDeleted
                        && d.Id != departmentId
                        && d.AffiliationId == department.AffiliationId
                        && d.Name.ToLower() == trimmedName.ToLower(),
                    ct
                );

            if (duplicateExists)
                throw new ConflictException("Department already exists in this affiliation");

            department.Name = trimmedName;
            await unitOfWork.CompleteAsync();
        }

        return MapToResponse(department);
    }

    public async Task DeleteDepartmentAsync(int departmentId, CancellationToken ct = default)
    {
        if (departmentId <= 0)
            throw new BadRequestException("Invalid department ID");

        var departmentRepo = unitOfWork.Repository<Department>();
        Department department = await departmentRepo
            .Query()
            .FirstOrDefaultAsync(d => d.Id == departmentId && !d.IsDeleted, ct)
            ?? throw new NotFoundException("Department not found");

        List<User> assignedUsers = await unitOfWork
            .Repository<User>()
            .Query()
            .Where(u => u.DepartmentId == departmentId && !u.IsDeleted)
            .ToListAsync(ct);

        foreach (User user in assignedUsers)
            user.DepartmentId = null;

        departmentRepo.Delete(department);
        await unitOfWork.CompleteAsync();
    }

    private static DepartmentResponseDto MapToResponse(Department department) =>
        new(
            department.Id,
            department.Name,
            department.AffiliationId,
            department.Affiliation is null || department.Affiliation.IsDeleted
                ? null
                : new DepartmentAffiliationDto(
                    department.Affiliation.Id,
                    department.Affiliation.Name,
                    department.Affiliation.City,
                    department.Affiliation.Country,
                    department.Affiliation.LogoUrl
                )
        );
}
