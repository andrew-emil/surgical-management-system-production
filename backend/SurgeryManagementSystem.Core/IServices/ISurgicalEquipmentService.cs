using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.SurgicalEquipments;

namespace SurgeryManagementSystem.Core.IServices;

public interface ISurgicalEquipmentService
{
    Task<PagedResult<SurgicalEquipmentResponseDto>> GetAllAsync(
        int page = 1,
        int pageSize = 20,
        string? search = null,
        CancellationToken ct = default
    );
    Task<SurgicalEquipmentResponseDto> GetByIdAsync(int id, CancellationToken ct = default);
    Task<SurgicalEquipmentResponseDto> CreateAsync(
        CreateSurgicalEquipmentDto dto,
        CancellationToken ct = default
    );
    Task<SurgicalEquipmentResponseDto> UpdateAsync(
        int id,
        UpdateSurgicalEquipmentDto dto,
        CancellationToken ct = default
    );
    Task DeleteAsync(int id, CancellationToken ct = default);
}
