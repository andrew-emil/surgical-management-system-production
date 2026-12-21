namespace SurgeryManagementSystem.Core.IServices;

public interface IPermissionProvider
{
    Task<IReadOnlyCollection<string>> GetPermissionCodesAsync(
        int? roleId,
        CancellationToken ct = default
    );
}
