using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Departments;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DepartmentsController(IDepartmentService departmentService) : ControllerBase
{
    [HttpGet("affiliation/{affiliationId:int}"), AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<DepartmentResponseDto>>> GetByAffiliation(
        int affiliationId,
        CancellationToken ct
    ) => Ok(await departmentService.GetDepartmentsByAffiliationAsync(affiliationId, ct));

    [HttpGet("{departmentId:int}"), Authorize]
    public async Task<ActionResult<DepartmentResponseDto>> GetById(
        int departmentId,
        CancellationToken ct
    ) => Ok(await departmentService.GetDepartmentByIdAsync(departmentId, ct));

    [HttpGet("{departmentId:int}/doctors"), Authorize]
    public async Task<ActionResult<IReadOnlyList<DepartmentDoctorDto>>> GetDoctors(
        int departmentId,
        CancellationToken ct
    ) => Ok(await departmentService.GetDepartmentDoctorsAsync(departmentId, ct));

    [HttpPost, Authorize(Policy = PermissionCodes.DepartmentsManage)]
    public async Task<ActionResult<DepartmentResponseDto>> Create(
        [FromBody] CreateDepartmentDto dto,
        CancellationToken ct
    )
    {
        DepartmentResponseDto department = await departmentService.CreateDepartmentAsync(dto, ct);
        return CreatedAtAction(
            nameof(GetById),
            new { departmentId = department.Id },
            department
        );
    }

    [HttpPut("{departmentId:int}"), Authorize(Policy = PermissionCodes.DepartmentsManage)]
    public async Task<ActionResult<DepartmentResponseDto>> Update(
        int departmentId,
        [FromBody] UpdateDepartmentDto dto,
        CancellationToken ct
    ) => Ok(await departmentService.UpdateDepartmentAsync(departmentId, dto, ct));

    [HttpDelete("{departmentId:int}"), Authorize(Policy = PermissionCodes.DepartmentsManage)]
    public async Task<IActionResult> Delete(int departmentId, CancellationToken ct)
    {
        await departmentService.DeleteDepartmentAsync(departmentId, ct);
        return NoContent();
    }
}
