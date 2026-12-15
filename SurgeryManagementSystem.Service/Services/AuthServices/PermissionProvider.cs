using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.IServices;

namespace SurgeryManagementSystem.Service.Services.AuthServices;

public class PermissionProvider(IUnitOfWork unitOfWork) : IPermissionProvider
{
    public async Task<IReadOnlyCollection<string>> GetPermissionCodesAsync(
        int? roleId,
        CancellationToken ct = default
    )
    {
        if (roleId is null)
            return [];

        return await unitOfWork
            .Repository<RolePermission>()
            .Query()
            .AsNoTracking()
            .Where(rp => rp.RoleId == roleId.Value)
            .Select(rp => rp.Permission.Code)
            .Distinct()
            .ToListAsync(ct);
    }
}
