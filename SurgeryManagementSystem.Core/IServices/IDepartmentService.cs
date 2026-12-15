using SurgeryManagementSystem.Shared.DTOs.Departments;

namespace SurgeryManagementSystem.Core.IServices;

public interface IDepartmentService
{
    Task<IReadOnlyList<DepartmentResponseDto>> GetDepartmentsByAffiliationAsync(
        int affiliationId,
        CancellationToken ct = default
    );
    Task<DepartmentResponseDto> GetDepartmentByIdAsync(int departmentId, CancellationToken ct = default);
    Task<IReadOnlyList<DepartmentDoctorDto>> GetDepartmentDoctorsAsync(
        int departmentId,
        CancellationToken ct = default
    );
    Task<DepartmentResponseDto> CreateDepartmentAsync(
        CreateDepartmentDto dto,
        CancellationToken ct = default
    );
    Task<DepartmentResponseDto> UpdateDepartmentAsync(
        int departmentId,
        UpdateDepartmentDto dto,
        CancellationToken ct = default
    );
    Task DeleteDepartmentAsync(int departmentId, CancellationToken ct = default);
}
