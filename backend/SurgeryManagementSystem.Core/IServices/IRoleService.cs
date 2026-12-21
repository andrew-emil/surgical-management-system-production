using SurgeryManagementSystem.Shared.DTOs.Roles;

namespace SurgeryManagementSystem.Core.IServices;

public interface IRoleService
{
    Task<IReadOnlyList<RoleResponseDto>> GetAllRolesAsync(CancellationToken ct = default);
    Task<RoleResponseDto> GetRoleByIdAsync(int roleId, CancellationToken ct = default);
    Task<RoleChildrenResponseDto> GetRoleChildrenAsync(int roleId, CancellationToken ct = default);
    Task<IReadOnlyList<PermissionDto>> GetAllPermissionsAsync(CancellationToken ct = default);
    Task<RoleResponseDto> CreateRoleAsync(CreateRoleDto dto, CancellationToken ct = default);
    Task<RoleResponseDto> UpdateRoleAsync(int roleId, UpdateRoleDto dto, CancellationToken ct = default);
    Task DeleteRoleAsync(int roleId, CancellationToken ct = default);
    Task AssignPermissionsAsync(
        int roleId,
        IReadOnlyCollection<int> permissionIds,
        CancellationToken ct = default
    );
}
