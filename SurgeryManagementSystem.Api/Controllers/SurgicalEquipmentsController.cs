using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.SurgicalEquipments;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/surgical-equipments")]
[Authorize]
public class SurgicalEquipmentsController(ISurgicalEquipmentService equipmentService)
    : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<SurgicalEquipmentResponseDto>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        CancellationToken ct = default
    ) => Ok(await equipmentService.GetAllAsync(page, pageSize, search, ct));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SurgicalEquipmentResponseDto>> GetById(
        int id,
        CancellationToken ct
    ) => Ok(await equipmentService.GetByIdAsync(id, ct));

    [HttpPost, Authorize(Policy = PermissionCodes.EquipmentsManage)]
    public async Task<ActionResult<SurgicalEquipmentResponseDto>> Create(
        [FromForm] CreateSurgicalEquipmentDto dto,
        CancellationToken ct
    )
    {
        SurgicalEquipmentResponseDto created = await equipmentService.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}"), Authorize(Policy = PermissionCodes.EquipmentsManage)]
    public async Task<ActionResult<SurgicalEquipmentResponseDto>> Update(
        int id,
        [FromForm] UpdateSurgicalEquipmentDto dto,
        CancellationToken ct
    ) => Ok(await equipmentService.UpdateAsync(id, dto, ct));

    [HttpDelete("{id:int}"), Authorize(Policy = PermissionCodes.EquipmentsManage)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await equipmentService.DeleteAsync(id, ct);
        return NoContent();
    }
}
