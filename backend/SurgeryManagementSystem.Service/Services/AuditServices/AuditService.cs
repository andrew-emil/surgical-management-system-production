using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Audit;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.AuditServices;

public class AuditService(IUnitOfWork unitOfWork) : IAuditService
{
    public async Task<PagedResult<AuditEntryDto>> GetAsync(
        AuditAction? action,
        DateTimeOffset? from,
        DateTimeOffset? to,
        int page,
        int pageSize,
        CancellationToken ct = default
    )
    {
        int requestedPage = page < 1 ? 1 : page;
        int requestedSize = pageSize < 1 ? 20 : pageSize > 100 ? 100 : pageSize;

        if (from is not null && to is not null && from > to)
            throw new BadRequestException("The from date must be before the to date");

        IQueryable<AuditLog> query = unitOfWork.Repository<AuditLog>().Query().AsNoTracking();

        if (action is not null)
            query = query.Where(a => a.Action == action);

        if (from is not null)
            query = query.Where(a => a.CreatedAt >= from);

        if (to is not null)
            query = query.Where(a => a.CreatedAt <= to);

        int totalCount = await query.CountAsync(ct);

        // Materialised before mapping: Action is stored through a value converter, so its name is
        // produced in memory rather than translated into SQL.
        List<AuditLog> entries = await query
            .OrderByDescending(a => a.CreatedAt)
            .ThenByDescending(a => a.Id)
            .Skip((requestedPage - 1) * requestedSize)
            .Take(requestedSize)
            .ToListAsync(ct);

        int totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)requestedSize);

        return new PagedResult<AuditEntryDto>(
            entries.Select(MapToDto).ToList(),
            totalCount,
            requestedPage,
            requestedSize,
            totalPages
        );
    }

    private static AuditEntryDto MapToDto(AuditLog entry) =>
        new(
            entry.Id,
            entry.CreatedAt,
            entry.ActorEmailSnapshot,
            entry.ActorRoleSnapshot,
            entry.Action.ToString(),
            entry.EntityName,
            entry.EntityId,
            entry.IpAddress?.ToString(),
            entry.UserAgent
        );
}
