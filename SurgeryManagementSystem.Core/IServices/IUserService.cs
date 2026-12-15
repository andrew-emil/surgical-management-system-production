using SurgeryManagementSystem.Shared.DTOs.Roles;
using SurgeryManagementSystem.Shared.DTOs.Users;

namespace SurgeryManagementSystem.Core.IServices;

public interface IUserService
{
    Task<UserProfileDto> GetUserProfileAsync(Guid userId, CancellationToken ct = default);
    Task<UpdateAccountResponseDto> UpdateAccountAsync(
        Guid userId,
        UpdateAccountDto dto,
        CancellationToken ct = default
    );
    Task DeleteAccountAsync(Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<UserTrainingProgressDto>> GetTrainingProgressAsync(
        Guid userId,
        CancellationToken ct = default
    );
    Task<IReadOnlyList<RoleTrainingRequirementDto>> GetRoleRequirementsAsync(
        Guid userId,
        CancellationToken ct = default
    );
}
