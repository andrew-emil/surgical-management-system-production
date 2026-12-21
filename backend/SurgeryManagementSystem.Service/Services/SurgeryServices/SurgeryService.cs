using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Audit;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Surgeries;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Service.Services.SurgeryServices;

/// <summary>
/// Read paths for the surgeries API. Visibility is decided here, once, so every endpoint answers the
/// same question the same way: a surgery the caller may not see is a 404, never a 403, because a 403
/// would confirm that a surgery with that id exists.
/// </summary>
public class SurgeryService(
    IUnitOfWork unitOfWork,
    IPermissionProvider permissionProvider,
    IAuditWriter auditWriter
) : ISurgeryService
{
    private const int DefaultPageSize = 20;
    private const int MaxPageSize = 100;

    public async Task<PagedResult<SurgerySummaryDto>> ListAsync(
        Guid callerId,
        SurgeryListQuery query,
        CancellationToken ct = default
    )
    {
        (int page, int pageSize) = NormalisePaging(query.Page, query.PageSize);
        IQueryable<Surgery> surgeries = await VisibleQueryAsync(callerId, ct);

        if (query.MineOnly)
        {
            surgeries = surgeries.Where(s =>
                s.LeadSurgeonId == callerId
                || s.TeamMembers.Any(m =>
                    m.DoctorId == callerId
                    && m.ParticipationStatus == ParticipationStatus.Approved
                )
            );
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            string term = query.Search.Trim();
            string pattern = $"%{term}%";
            surgeries = surgeries.Where(s =>
                EF.Functions.ILike(s.Title, pattern)
                || EF.Functions.ILike(s.CptCode, pattern)
                || EF.Functions.ILike(s.IcdCode, pattern)
            );
        }

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (
                !Enum.TryParse(query.Status.Trim(), ignoreCase: true, out SurgeryStatus status)
                || !Enum.IsDefined(status)
            )
            {
                throw new BadRequestException(
                    $"Surgery status \"{query.Status}\" is not valid. Allowed values: "
                        + string.Join(", ", Enum.GetNames<SurgeryStatus>())
                );
            }

            surgeries = surgeries.Where(s => s.Status == status);
        }

        if (query.AffiliationId is int affiliationId)
            surgeries = surgeries.Where(s => s.AffiliationId == affiliationId);

        if (query.From is DateTimeOffset from)
            surgeries = surgeries.Where(s => s.ScheduledStartAt >= from);

        if (query.To is DateTimeOffset to)
            surgeries = surgeries.Where(s => s.ScheduledStartAt <= to);

        surgeries = surgeries.OrderBy(s => s.ScheduledStartAt).ThenBy(s => s.Title);

        return await PageAsync(surgeries, page, pageSize, ct);
    }

    public async Task<SurgeryDetailDto> GetAsync(
        Guid callerId,
        Guid surgeryId,
        CancellationToken ct = default
    )
    {
        if (surgeryId == Guid.Empty)
            throw new BadRequestException("Invalid surgery id.");

        IQueryable<Surgery> visible = await VisibleQueryAsync(callerId, ct);
        Surgery surgery =
            await visible
                .Include(s => s.Affiliation)
                .Include(s => s.Department)
                .Include(s => s.ProcedureType)
                .Include(s => s.LeadSurgeon)
                .Include(s => s.TeamMembers)
                    .ThenInclude(m => m.Doctor)
                .Include(s => s.TeamMembers)
                    .ThenInclude(m => m.SurgicalRole)
                .Include(s => s.Outcome)
                    .ThenInclude(o => o!.RecordedBy)
                .Include(s => s.EquipmentAssignments)
                    .ThenInclude(e => e.SurgicalEquipment)
                .FirstOrDefaultAsync(s => s.Id == surgeryId, ct)
            ?? throw new NotFoundException("Surgery not found.");

        int pendingRequests = await unitOfWork
            .Repository<SurgeryParticipationRequest>()
            .Query()
            .CountAsync(
                r => r.SurgeryId == surgeryId && r.Status == ParticipationRequestStatus.Pending,
                ct
            );

        SurgeryOutcome? outcome = surgery.Outcome;
        return new SurgeryDetailDto(
            surgery.Id,
            surgery.Title,
            surgery.Status.ToString(),
            surgery.ScheduledStartAt,
            surgery.ScheduledEndAt,
            surgery.AffiliationId,
            surgery.Affiliation.Name,
            surgery.DepartmentId,
            surgery.Department.Name,
            surgery.ProcedureTypeId,
            surgery.ProcedureType.Name,
            surgery.LeadSurgeonId,
            FullName(surgery.LeadSurgeon),
            surgery.CptCode,
            surgery.IcdCode,
            surgery.EstimatedBloodLossMl,
            surgery.BloodProductsUsed,
            surgery.PatientReferenceCode,
            surgery.PatientBmi,
            surgery.PatientComorbidities,
            surgery.PrimaryDiagnosis,
            surgery.TotalSlots,
            surgery.ApprovedTeamCount,
            surgery.OpenSlotsCount,
            surgery.AverageRating,
            surgery.RatingCount,
            surgery
                .TeamMembers.OrderBy(m => m.JoinedAt)
                .Select(m => new SurgeryTeamMemberDto(
                    m.Id,
                    m.DoctorId,
                    FullName(m.Doctor),
                    m.SurgicalRole.Name,
                    m.ParticipationStatus.ToString(),
                    m.JoinedAt
                ))
                .ToList(),
            outcome is null
                ? null
                : new SurgeryOutcomeDto(
                    outcome.SurgicalTimeMinutes,
                    outcome.Outcome.ToString(),
                    outcome.DischargeStatus.ToString(),
                    outcome.DischargedAt,
                    outcome.Complications,
                    outcome.ComplicationNotes,
                    outcome.CaseNotes,
                    FullName(outcome.RecordedBy),
                    outcome.UpdatedAt
                ),
            surgery
                .EquipmentAssignments.OrderBy(e => e.SurgicalEquipment.Name)
                .Select(e => new SurgeryEquipmentDto(
                    e.SurgicalEquipmentId,
                    e.SurgicalEquipment.Name,
                    e.Quantity
                ))
                .ToList(),
            pendingRequests,
            surgery.RowVersion,
            surgery.CreatedAt,
            surgery.UpdatedAt
        );
    }

    public async Task<SurgeryFormDto> GetFormAsync(
        Guid callerId,
        Guid surgeryId,
        CancellationToken ct = default
    )
    {
        if (surgeryId == Guid.Empty)
            throw new BadRequestException("Invalid surgery id.");

        IQueryable<Surgery> visible = await VisibleQueryAsync(callerId, ct);
        Surgery surgery =
            await visible
                .Include(s => s.EquipmentAssignments)
                    .ThenInclude(e => e.SurgicalEquipment)
                .FirstOrDefaultAsync(s => s.Id == surgeryId, ct)
            ?? throw new NotFoundException("Surgery not found.");

        return new SurgeryFormDto(
            surgery.Id,
            surgery.Title,
            surgery.AffiliationId,
            surgery.DepartmentId,
            surgery.ProcedureTypeId,
            surgery.LeadSurgeonId,
            surgery.ScheduledStartAt,
            surgery.ScheduledEndAt,
            surgery.TotalSlots,
            surgery.CptCode,
            surgery.IcdCode,
            surgery.EstimatedBloodLossMl,
            surgery.BloodProductsUsed,
            surgery.PatientReferenceCode,
            surgery.PatientBmi,
            surgery.PatientComorbidities,
            surgery.PrimaryDiagnosis,
            surgery
                .EquipmentAssignments.OrderBy(e => e.SurgicalEquipment.Name)
                .Select(e => new SurgeryEquipmentDto(
                    e.SurgicalEquipmentId,
                    e.SurgicalEquipment.Name,
                    e.Quantity
                ))
                .ToList(),
            surgery.RowVersion
        );
    }


    public async Task<SurgeryDetailDto> CreateAsync(
        Guid callerId,
        CreateSurgeryDto dto,
        CancellationToken ct = default
    )
    {
        await EnsureCanCreateAsync(callerId, dto.LeadSurgeonId, ct);
        await ValidateAsync(dto.AffiliationId, dto.DepartmentId, dto.ProcedureTypeId, dto.LeadSurgeonId, dto.ScheduledStartAt, dto.ScheduledEndAt, dto.TotalSlots, dto.PatientBmi, dto.PatientComorbidities, ct);
        await EnsureNoOverlapAsync(dto.LeadSurgeonId, dto.ScheduledStartAt, dto.ScheduledEndAt, excludeSurgeryId: null, ct);

        var surgery = new Surgery
        {
            Id = Guid.NewGuid(),
            Title = dto.Title.Trim(),
            AffiliationId = dto.AffiliationId,
            DepartmentId = dto.DepartmentId,
            ProcedureTypeId = dto.ProcedureTypeId,
            LeadSurgeonId = dto.LeadSurgeonId,
            ScheduledStartAt = dto.ScheduledStartAt,
            ScheduledEndAt = dto.ScheduledEndAt,
            Status = SurgeryStatus.Scheduled,
            TotalSlots = dto.TotalSlots,
            ApprovedTeamCount = 0,
            CptCode = dto.CptCode.Trim(),
            IcdCode = dto.IcdCode.Trim(),
            EstimatedBloodLossMl = dto.EstimatedBloodLossMl,
            BloodProductsUsed = dto.BloodProductsUsed,
            PatientReferenceCode = dto.PatientReferenceCode,
            PatientBmi = dto.PatientBmi,
            PatientComorbidities = NormaliseList(dto.PatientComorbidities),
            PrimaryDiagnosis = dto.PrimaryDiagnosis,
        };

        var repository = unitOfWork.Repository<Surgery>();
        await repository.AddAsync(surgery);
        await ReplaceEquipmentAsync(surgery, dto.Equipment, ct);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Insert,
                nameof(Surgery),
                surgery.Id.ToString(),
                NewValues: new
                {
                    surgery.Title,
                    surgery.AffiliationId,
                    surgery.DepartmentId,
                    surgery.ProcedureTypeId,
                    surgery.LeadSurgeonId,
                    surgery.ScheduledStartAt,
                    surgery.ScheduledEndAt,
                    surgery.TotalSlots,
                },
                ActorUserId: callerId
            ),
            ct
        );

        return await GetAsync(callerId, surgery.Id, ct);
    }

    public async Task<SurgeryDetailDto> UpdateAsync(
        Guid callerId,
        Guid surgeryId,
        UpdateSurgeryDto dto,
        CancellationToken ct = default
    )
    {
        Surgery surgery = await LoadForWriteAsync(callerId, surgeryId, ct);

        if (surgery.Status == SurgeryStatus.Completed)
            throw new ConflictException("A completed surgery cannot be edited.");

        if (dto.RowVersion != 0 && dto.RowVersion != surgery.RowVersion)
            throw new ConflictException(
                "This surgery changed since you loaded it. Reload and try again."
            );

        await ValidateAsync(dto.AffiliationId, dto.DepartmentId, dto.ProcedureTypeId, dto.LeadSurgeonId, dto.ScheduledStartAt, dto.ScheduledEndAt, dto.TotalSlots, dto.PatientBmi, dto.PatientComorbidities, ct);
        await EnsureNoOverlapAsync(dto.LeadSurgeonId, dto.ScheduledStartAt, dto.ScheduledEndAt, surgery.Id, ct);

        var oldValues = new
        {
            surgery.Title,
            surgery.ScheduledStartAt,
            surgery.ScheduledEndAt,
            surgery.TotalSlots,
            surgery.LeadSurgeonId,
        };

        surgery.Title = dto.Title.Trim();
        surgery.AffiliationId = dto.AffiliationId;
        surgery.DepartmentId = dto.DepartmentId;
        surgery.ProcedureTypeId = dto.ProcedureTypeId;
        surgery.LeadSurgeonId = dto.LeadSurgeonId;
        surgery.ScheduledStartAt = dto.ScheduledStartAt;
        surgery.ScheduledEndAt = dto.ScheduledEndAt;
        surgery.TotalSlots = dto.TotalSlots;
        surgery.CptCode = dto.CptCode.Trim();
        surgery.IcdCode = dto.IcdCode.Trim();
        surgery.EstimatedBloodLossMl = dto.EstimatedBloodLossMl;
        surgery.BloodProductsUsed = dto.BloodProductsUsed;
        surgery.PatientReferenceCode = dto.PatientReferenceCode;
        surgery.PatientBmi = dto.PatientBmi;
        surgery.PatientComorbidities = NormaliseList(dto.PatientComorbidities);
        surgery.PrimaryDiagnosis = dto.PrimaryDiagnosis;

        await ReplaceEquipmentAsync(surgery, dto.Equipment, ct);
        unitOfWork.Repository<Surgery>().Update(surgery);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Update,
                nameof(Surgery),
                surgery.Id.ToString(),
                OldValues: oldValues,
                NewValues: new
                {
                    surgery.Title,
                    surgery.ScheduledStartAt,
                    surgery.ScheduledEndAt,
                    surgery.TotalSlots,
                    surgery.LeadSurgeonId,
                },
                ActorUserId: callerId
            ),
            ct
        );

        return await GetAsync(callerId, surgery.Id, ct);
    }

    public async Task DeleteAsync(Guid callerId, Guid surgeryId, CancellationToken ct = default)
    {
        Surgery surgery = await LoadForWriteAsync(callerId, surgeryId, ct);

        surgery.IsDeleted = true;
        surgery.DeletedAt = DateTimeOffset.UtcNow;
        unitOfWork.Repository<Surgery>().Update(surgery);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Delete,
                nameof(Surgery),
                surgery.Id.ToString(),
                OldValues: new { surgery.Title, surgery.ScheduledStartAt },
                ActorUserId: callerId
            ),
            ct
        );
    }

    /// <summary>Anyone with surgeries.manage may create; otherwise the caller must be the lead.</summary>
    private async Task EnsureCanCreateAsync(Guid callerId, Guid leadSurgeonId, CancellationToken ct)
    {
        if (callerId == leadSurgeonId)
            return;

        if (await HasPermissionAsync(callerId, PermissionCodes.SurgeriesManage, ct))
            return;

        throw new ForbiddenException("Only the lead surgeon or an administrator can create this surgery.");
    }

    /// <summary>Loads a surgery the caller may edit: its lead, or someone with surgeries.manage.</summary>
    private async Task<Surgery> LoadForWriteAsync(Guid callerId, Guid surgeryId, CancellationToken ct)
    {
        if (surgeryId == Guid.Empty)
            throw new BadRequestException("Invalid surgery id.");

        Surgery surgery =
            await unitOfWork
                .Repository<Surgery>()
                .Query()
                .FirstOrDefaultAsync(s => s.Id == surgeryId && !s.IsDeleted, ct)
            ?? throw new NotFoundException("Surgery not found.");

        if (surgery.LeadSurgeonId == callerId)
            return surgery;

        if (await HasPermissionAsync(callerId, PermissionCodes.SurgeriesManage, ct))
            return surgery;

        throw new ForbiddenException("Only the lead surgeon or an administrator can change this surgery.");
    }

    private async Task<bool> HasPermissionAsync(Guid callerId, string code, CancellationToken ct)
    {
        User user =
            await unitOfWork.Repository<User>().GetByIdAsync(callerId)
            ?? throw new UnauthorizedException("The signed-in account could not be resolved.");

        IReadOnlyCollection<string> permissions = await permissionProvider.GetPermissionCodesAsync(
            user.RoleId,
            ct
        );
        return permissions.Contains(code);
    }

    private async Task ValidateAsync(
        int affiliationId,
        int departmentId,
        int procedureTypeId,
        Guid leadSurgeonId,
        DateTimeOffset start,
        DateTimeOffset end,
        int totalSlots,
        decimal? patientBmi,
        IReadOnlyList<string>? comorbidities,
        CancellationToken ct
    )
    {
        if (end <= start)
            throw new BadRequestException("The end time must be after the start time.");

        if (totalSlots < 1)
            throw new BadRequestException("A surgery needs at least one slot.");

        if (patientBmi is decimal bmi && (bmi <= 0 || bmi > 100))
            throw new BadRequestException("Patient BMI must be between 0 and 100.");

        if (comorbidities is { Count: > 20 })
            throw new BadRequestException("At most 20 comorbidities can be recorded.");

        if (comorbidities is not null && comorbidities.Any(c => c.Length > 100))
            throw new BadRequestException("Each comorbidity must be 100 characters or fewer.");

        bool affiliationExists = await unitOfWork
            .Repository<Affiliation>()
            .Query()
            .AnyAsync(a => a.Id == affiliationId && !a.IsDeleted, ct);
        if (!affiliationExists)
            throw new BadRequestException("The affiliation does not exist.");

        bool departmentFits = await unitOfWork
            .Repository<Department>()
            .Query()
            .AnyAsync(
                d => d.Id == departmentId && d.AffiliationId == affiliationId && !d.IsDeleted,
                ct
            );
        if (!departmentFits)
            throw new BadRequestException("The department does not belong to that affiliation.");

        bool procedureExists = await unitOfWork
            .Repository<ProcedureType>()
            .Query()
            .AnyAsync(p => p.Id == procedureTypeId, ct);
        if (!procedureExists)
            throw new BadRequestException("The procedure type does not exist.");

        User? lead = await unitOfWork.Repository<User>().GetByIdAsync(leadSurgeonId);
        if (lead is null || lead.AccountStatus != AccountStatus.Active)
            throw new BadRequestException("The lead surgeon must be an active account.");
    }

    private async Task EnsureNoOverlapAsync(
        Guid leadSurgeonId,
        DateTimeOffset start,
        DateTimeOffset end,
        Guid? excludeSurgeryId,
        CancellationToken ct
    )
    {
        bool overlaps = await unitOfWork
            .Repository<Surgery>()
            .Query()
            .AnyAsync(
                s =>
                    !s.IsDeleted
                    && s.LeadSurgeonId == leadSurgeonId
                    && s.Status != SurgeryStatus.Completed
                    && s.Id != excludeSurgeryId
                    && s.ScheduledStartAt < end
                    && s.ScheduledEndAt > start,
                ct
            );

        if (overlaps)
            throw new ConflictException("That surgeon already leads a surgery in that time.");
    }

    private async Task ReplaceEquipmentAsync(
        Surgery surgery,
        IReadOnlyList<SurgeryEquipmentInputDto>? inputs,
        CancellationToken ct
    )
    {
        var repository = unitOfWork.Repository<SurgeryEquipmentAssignment>();

        if (surgery.EquipmentAssignments.Count > 0)
        {
            repository.DeleteRange(surgery.EquipmentAssignments.ToList());
            surgery.EquipmentAssignments.Clear();
        }

        if (inputs is null || inputs.Count == 0)
            return;

        List<int> ids = inputs.Select(i => i.SurgicalEquipmentId).Distinct().ToList();
        int known = await unitOfWork
            .Repository<SurgicalEquipment>()
            .Query()
            .CountAsync(e => ids.Contains(e.Id), ct);
        if (known != ids.Count)
            throw new BadRequestException("One of the equipment ids does not exist.");

        foreach (SurgeryEquipmentInputDto input in inputs)
        {
            if (input.Quantity < 1)
                throw new BadRequestException("Equipment quantity must be at least 1.");

            surgery.EquipmentAssignments.Add(
                new SurgeryEquipmentAssignment
                {
                    SurgeryId = surgery.Id,
                    SurgicalEquipmentId = input.SurgicalEquipmentId,
                    Quantity = input.Quantity,
                }
            );
        }
    }

    private static string[] NormaliseList(IReadOnlyList<string>? values) =>
        values is null
            ? Array.Empty<string>()
            : values
                .Where(v => !string.IsNullOrWhiteSpace(v))
                .Select(v => v.Trim())
                .ToArray();

    public async Task<PagedResult<SurgerySummaryDto>> OpenSlotsAsync(
        Guid callerId,
        int page,
        int pageSize,
        CancellationToken ct = default
    )
    {
        (int normalisedPage, int normalisedSize) = NormalisePaging(page, pageSize);
        DateTimeOffset now = DateTimeOffset.UtcNow;

        IQueryable<Surgery> surgeries = (await VisibleQueryAsync(callerId, ct))
            .Where(s =>
                s.Status == SurgeryStatus.Scheduled
                && s.OpenSlotsCount > 0
                && s.ScheduledStartAt > now
            )
            .OrderBy(s => s.ScheduledStartAt)
            .ThenBy(s => s.Title);

        return await PageAsync(surgeries, normalisedPage, normalisedSize, ct);
    }

    /// <summary>
    /// The surgeries this caller may see: all of them with surgeries.view, otherwise the ones they
    /// lead, the ones they are approved on, and the ones they have asked to join.
    /// </summary>
    private async Task<IQueryable<Surgery>> VisibleQueryAsync(Guid callerId, CancellationToken ct)
    {
        User user =
            await unitOfWork.Repository<User>().GetByIdAsync(callerId)
            ?? throw new UnauthorizedException("The signed-in account could not be resolved.");

        IReadOnlyCollection<string> permissions = await permissionProvider.GetPermissionCodesAsync(
            user.RoleId,
            ct
        );

        IQueryable<Surgery> query = unitOfWork
            .Repository<Surgery>()
            .Query()
            .AsNoTracking()
            .Where(s => !s.IsDeleted);

        if (permissions.Contains(PermissionCodes.SurgeriesView))
            return query;

        return query.Where(s =>
            s.LeadSurgeonId == callerId
            || s.TeamMembers.Any(m =>
                m.DoctorId == callerId && m.ParticipationStatus == ParticipationStatus.Approved
            )
            || s.ParticipationRequests.Any(r => r.TraineeId == callerId)
        );
    }

    private static async Task<PagedResult<SurgerySummaryDto>> PageAsync(
        IQueryable<Surgery> surgeries,
        int page,
        int pageSize,
        CancellationToken ct
    )
    {
        int totalCount = await surgeries.CountAsync(ct);
        int totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)pageSize);

        // The enum is projected as the enum and turned into its name here, because a translation of
        // ToString() inside the query is provider-dependent.
        var rows = await surgeries
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(s => new
            {
                s.Id,
                s.Title,
                s.Status,
                s.ScheduledStartAt,
                s.ScheduledEndAt,
                AffiliationName = s.Affiliation.Name,
                DepartmentName = s.Department.Name,
                ProcedureTypeName = s.ProcedureType.Name,
                LeadSurgeon = s.LeadSurgeon,
                s.TotalSlots,
                s.ApprovedTeamCount,
                s.OpenSlotsCount,
                s.CptCode,
                s.IcdCode,
            })
            .ToListAsync(ct);

        List<SurgerySummaryDto> items = rows
            .Select(s => new SurgerySummaryDto(
                s.Id,
                s.Title,
                s.Status.ToString(),
                s.ScheduledStartAt,
                s.ScheduledEndAt,
                s.AffiliationName,
                s.DepartmentName,
                s.ProcedureTypeName,
                FullName(s.LeadSurgeon),
                s.TotalSlots,
                s.ApprovedTeamCount,
                s.OpenSlotsCount,
                s.CptCode,
                s.IcdCode
            ))
            .ToList();

        return new PagedResult<SurgerySummaryDto>(items, totalCount, page, pageSize, totalPages);
    }

    private static (int Page, int PageSize) NormalisePaging(int page, int pageSize)
    {
        int normalisedPage = page < 1 ? 1 : page;
        int normalisedSize =
            pageSize < 1 || pageSize > MaxPageSize
                ? DefaultPageSize
                : pageSize;
        return (normalisedPage, normalisedSize);
    }

    private static string FullName(User? user) =>
        user is null ? "Unknown" : $"{user.FirstName} {user.LastName}".Trim();
}
