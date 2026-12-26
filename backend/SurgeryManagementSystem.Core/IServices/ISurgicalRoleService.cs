using SurgeryManagementSystem.Shared.DTOs.SurgicalRoles;

namespace SurgeryManagementSystem.Core.IServices;

public interface ISurgicalRoleService
{
    Task<IReadOnlyList<SurgicalRoleDto>> GetAllAsync(CancellationToken ct = default);

    Task<SurgicalRoleDto> GetByIdAsync(int surgicalRoleId, CancellationToken ct = default);

    Task<SurgicalRoleDto> CreateAsync(CreateSurgicalRoleDto dto, CancellationToken ct = default);

    Task<SurgicalRoleDto> UpdateAsync(
        int surgicalRoleId,
        UpdateSurgicalRoleDto dto,
        CancellationToken ct = default
    );

    Task DeleteAsync(int surgicalRoleId, CancellationToken ct = default);
}
