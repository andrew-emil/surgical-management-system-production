using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.ProcedureTypes;

namespace SurgeryManagementSystem.Api.Controllers;

/// <summary>
/// Reads are open to any authenticated user because create-surgery and the role form both need the
/// list; writing is what the proceduretypes.manage permission guards.
/// </summary>
[ApiController]
[Route("api/procedure-types")]
public class ProcedureTypesController(IProcedureTypeService procedureTypeService)
    : ControllerBase
{
    [HttpGet, Authorize]
    public async Task<ActionResult<IReadOnlyList<ProcedureTypeDto>>> GetAll(CancellationToken ct) =>
        Ok(await procedureTypeService.GetAllAsync(ct));

    [HttpGet("{procedureTypeId:int}"), Authorize]
    public async Task<ActionResult<ProcedureTypeDto>> GetById(
        int procedureTypeId,
        CancellationToken ct
    ) => Ok(await procedureTypeService.GetByIdAsync(procedureTypeId, ct));

    [HttpPost, Authorize(Policy = PermissionCodes.ProcedureTypesManage)]
    public async Task<ActionResult<ProcedureTypeCreatedResponse>> Create(
        [FromBody] CreateProcedureTypeDto dto,
        CancellationToken ct
    )
    {
        ProcedureTypeDto created = await procedureTypeService.CreateAsync(dto, ct);
        var response = new ProcedureTypeCreatedResponse("Procedure type created.", created);

        return CreatedAtAction(
            nameof(GetById),
            new { procedureTypeId = created.Id },
            response
        );
    }

    [HttpPut("{procedureTypeId:int}"), Authorize(Policy = PermissionCodes.ProcedureTypesManage)]
    public async Task<ActionResult<ProcedureTypeDto>> Update(
        int procedureTypeId,
        [FromBody] UpdateProcedureTypeDto dto,
        CancellationToken ct
    ) => Ok(await procedureTypeService.UpdateAsync(procedureTypeId, dto, ct));

    [HttpDelete("{procedureTypeId:int}"), Authorize(Policy = PermissionCodes.ProcedureTypesManage)]
    public async Task<IActionResult> Delete(int procedureTypeId, CancellationToken ct)
    {
        await procedureTypeService.DeleteAsync(procedureTypeId, ct);
        return NoContent();
    }
}
