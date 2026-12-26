using SurgeryManagementSystem.Shared.DTOs.ProcedureTypes;

namespace SurgeryManagementSystem.Core.IServices;

public interface IProcedureTypeService
{
    Task<IReadOnlyList<ProcedureTypeDto>> GetAllAsync(CancellationToken ct = default);

    Task<ProcedureTypeDto> GetByIdAsync(int procedureTypeId, CancellationToken ct = default);

    Task<ProcedureTypeDto> CreateAsync(CreateProcedureTypeDto dto, CancellationToken ct = default);

    Task<ProcedureTypeDto> UpdateAsync(
        int procedureTypeId,
        UpdateProcedureTypeDto dto,
        CancellationToken ct = default
    );

    Task DeleteAsync(int procedureTypeId, CancellationToken ct = default);
}
