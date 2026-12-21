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

    /// <summary>Registrations waiting for approval, oldest first.</summary>
    Task<IReadOnlyList<PendingUserDto>> GetPendingRegistrationsAsync(
        CancellationToken ct = default
    );

    /// <summary>Activates a pending account so its owner can sign in.</summary>
    Task ApproveRegistrationAsync(Guid userId, CancellationToken ct = default);

    /// <summary>Refuses a pending account, with an optional reason for the audit trail.</summary>
    Task RejectRegistrationAsync(Guid userId, string? reason, CancellationToken ct = default);
}
