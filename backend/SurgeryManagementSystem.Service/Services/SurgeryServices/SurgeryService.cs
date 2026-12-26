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

        // The detail screen's own fields, not the surgery row with six included graphs behind it.
        // Every User the old version loaded - the lead surgeon and whoever recorded the outcome -
        // came with its password hash; here only the two name columns are read.
        var surgery = await visible
            .Where(s => s.Id == surgeryId)
            .Select(s => new
            {
                s.Id,
                s.Title,
                s.Status,
                s.ScheduledStartAt,
                s.ScheduledEndAt,
                s.AffiliationId,
                AffiliationName = s.Affiliation.Name,
                s.DepartmentId,
                DepartmentName = s.Department.Name,
                s.ProcedureTypeId,
                ProcedureTypeName = s.ProcedureType.Name,
                s.LeadSurgeonId,
                LeadSurgeonFirstName = s.LeadSurgeon == null ? null : s.LeadSurgeon.FirstName,
                LeadSurgeonLastName = s.LeadSurgeon == null ? null : s.LeadSurgeon.LastName,
                s.CptCode,
                s.IcdCode,
                s.EstimatedBloodLossMl,
                s.BloodProductsUsed,
                s.PatientReferenceCode,
                s.PatientBmi,
                s.PatientComorbidities,
                s.PrimaryDiagnosis,
                s.TotalSlots,
                s.ApprovedTeamCount,
                s.OpenSlotsCount,
                s.AverageRating,
                s.RatingCount,
                Team = s.TeamMembers
                    .OrderBy(m => m.JoinedAt)
                    .Select(m => new
                    {
                        m.Id,
                        m.DoctorId,
                        DoctorFirstName = m.Doctor == null ? null : m.Doctor.FirstName,
                        DoctorLastName = m.Doctor == null ? null : m.Doctor.LastName,
                        SurgicalRoleName = m.SurgicalRole.Name,
                        m.ParticipationStatus,
                        m.JoinedAt,
                    })
                    .ToList(),
                OutcomeSurgicalTimeMinutes = s.Outcome == null ? null : (int?)s.Outcome.SurgicalTimeMinutes,
                OutcomeKind = s.Outcome == null ? null : (SurgicalOutcome?)s.Outcome.Outcome,
                OutcomeDischargeStatus = s.Outcome == null ? null : (DischargeStatus?)s.Outcome.DischargeStatus,
                OutcomeDischargedAt = s.Outcome == null ? null : s.Outcome.DischargedAt,
                OutcomeComplications = s.Outcome == null ? null : s.Outcome.Complications,
                OutcomeComplicationNotes = s.Outcome == null ? null : s.Outcome.ComplicationNotes,
                OutcomeCaseNotes = s.Outcome == null ? null : s.Outcome.CaseNotes,
                OutcomeRecordedByFirstName = s.Outcome == null || s.Outcome.RecordedBy == null
                    ? null
                    : s.Outcome.RecordedBy.FirstName,
                OutcomeRecordedByLastName = s.Outcome == null || s.Outcome.RecordedBy == null
                    ? null
                    : s.Outcome.RecordedBy.LastName,
                OutcomeUpdatedAt = s.Outcome == null ? null : (DateTimeOffset?)s.Outcome.UpdatedAt,
                Equipment = s.EquipmentAssignments
                    .OrderBy(e => e.SurgicalEquipment.Name)
                    .Select(e => new SurgeryEquipmentDto(
                        e.SurgicalEquipmentId,
                        e.SurgicalEquipment.Name,
                        e.Quantity
                    ))
                    .ToList(),
                s.RowVersion,
                s.CreatedAt,
                s.UpdatedAt,
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Surgery not found.");

        int pendingRequests = await unitOfWork
            .Repository<SurgeryParticipationRequest>()
            .Query()
            .CountAsync(
                r => r.SurgeryId == surgeryId && r.Status == ParticipationRequestStatus.Pending,
                ct
            );

        return new SurgeryDetailDto(
            surgery.Id,
            surgery.Title,
            surgery.Status.ToString(),
            surgery.ScheduledStartAt,
            surgery.ScheduledEndAt,
            surgery.AffiliationId,
            surgery.AffiliationName,
            surgery.DepartmentId,
            surgery.DepartmentName,
            surgery.ProcedureTypeId,
            surgery.ProcedureTypeName,
            surgery.LeadSurgeonId,
            FullName(surgery.LeadSurgeonFirstName, surgery.LeadSurgeonLastName),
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
                .Team.Select(m => new SurgeryTeamMemberDto(
                    m.Id,
                    m.DoctorId,
                    FullName(m.DoctorFirstName, m.DoctorLastName),
                    m.SurgicalRoleName,
                    m.ParticipationStatus.ToString(),
                    m.JoinedAt
                ))
                .ToList(),
            surgery.OutcomeKind is null
                ? null
                : new SurgeryOutcomeDto(
                    surgery.OutcomeSurgicalTimeMinutes ?? 0,
                    surgery.OutcomeKind.ToString()!,
                    surgery.OutcomeDischargeStatus?.ToString() ?? string.Empty,
                    surgery.OutcomeDischargedAt,
                    surgery.OutcomeComplications ?? [],
                    surgery.OutcomeComplicationNotes,
                    surgery.OutcomeCaseNotes,
                    FullName(surgery.OutcomeRecordedByFirstName, surgery.OutcomeRecordedByLastName),
                    surgery.OutcomeUpdatedAt ?? default
                ),
            surgery.Equipment,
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
        // The form's own fields plus the equipment it lists, instead of the surgery row with every
        // column and each assignment joined to the whole equipment row.
        var surgery = await visible
            .Where(s => s.Id == surgeryId)
            .Select(s => new
            {
                s.Id,
                s.Title,
                s.AffiliationId,
                s.DepartmentId,
                s.ProcedureTypeId,
                s.LeadSurgeonId,
                s.ScheduledStartAt,
                s.ScheduledEndAt,
                s.TotalSlots,
                s.CptCode,
                s.IcdCode,
                s.EstimatedBloodLossMl,
                s.BloodProductsUsed,
                s.PatientReferenceCode,
                s.PatientBmi,
                s.PatientComorbidities,
                s.PrimaryDiagnosis,
                Equipment = s.EquipmentAssignments
                    .OrderBy(e => e.SurgicalEquipment.Name)
                    .Select(e => new SurgeryEquipmentDto(
                        e.SurgicalEquipmentId,
                        e.SurgicalEquipment.Name,
                        e.Quantity
                    ))
                    .ToList(),
                s.RowVersion,
            })
            .FirstOrDefaultAsync(ct)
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
            surgery.Equipment,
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


    public async Task<SurgeryDetailDto> RecordOutcomeAsync(
        Guid callerId,
        Guid surgeryId,
        RecordOutcomeDto dto,
        CancellationToken ct = default
    )
    {
        Surgery surgery = await LoadForWriteAsync(callerId, surgeryId, ct);

        if (surgery.Status == SurgeryStatus.Completed)
            throw new ConflictException("This surgery already has an outcome.");

        if (dto.SurgicalTimeMinutes <= 0)
            throw new BadRequestException("Surgical time must be a positive number of minutes.");

        if (
            !Enum.TryParse(dto.Outcome, ignoreCase: true, out SurgicalOutcome outcome)
            || !Enum.IsDefined(outcome)
        )
            throw new BadRequestException(
                "Outcome must be one of: " + string.Join(", ", Enum.GetNames<SurgicalOutcome>())
            );

        if (
            !Enum.TryParse(dto.DischargeStatus, ignoreCase: true, out DischargeStatus discharge)
            || !Enum.IsDefined(discharge)
        )
            throw new BadRequestException(
                "Discharge status must be one of: "
                    + string.Join(", ", Enum.GetNames<DischargeStatus>())
            );

        if (dto.Complications is { Count: > 20 })
            throw new BadRequestException("At most 20 complications can be recorded.");

        var outcomeRow = new SurgeryOutcome
        {
            SurgeryId = surgery.Id,
            SurgicalTimeMinutes = dto.SurgicalTimeMinutes,
            Outcome = outcome,
            DischargeStatus = discharge,
            DischargedAt = dto.DischargedAt,
            Complications = NormaliseList(dto.Complications),
            ComplicationNotes = dto.ComplicationNotes,
            CaseNotes = dto.CaseNotes,
            RecordedById = callerId,
        };

        await unitOfWork.Repository<SurgeryOutcome>().AddAsync(outcomeRow);

        // The outcome is the only thing that completes a surgery, and it does it in one save so a
        // failure cannot leave a completed surgery with no outcome.
        surgery.Status = SurgeryStatus.Completed;
        unitOfWork.Repository<Surgery>().Update(surgery);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Update,
                nameof(Surgery),
                surgery.Id.ToString(),
                NewValues: new
                {
                    Status = surgery.Status.ToString(),
                    outcomeRow.SurgicalTimeMinutes,
                    Outcome = outcomeRow.Outcome.ToString(),
                    DischargeStatus = outcomeRow.DischargeStatus.ToString(),
                },
                ActorUserId: callerId
            ),
            ct
        );

        return await GetAsync(callerId, surgery.Id, ct);
    }


    public async Task<IReadOnlyList<RatingDto>> ListRatingsAsync(
        Guid callerId,
        Guid surgeryId,
        CancellationToken ct = default
    )
    {
        IQueryable<Surgery> visible = await VisibleQueryAsync(callerId, ct);
        bool exists = await visible.AnyAsync(s => s.Id == surgeryId, ct);
        if (!exists)
            throw new NotFoundException("Surgery not found.");

        return await unitOfWork
            .Repository<SurgeryRating>()
            .Query()
            .AsNoTracking()
            .Where(r => r.SurgeryId == surgeryId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new RatingDto(
                r.Id,
                r.ReviewerId,
                r.Reviewer.FirstName + " " + r.Reviewer.LastName,
                r.Stars,
                r.Comment,
                r.CreatedAt
            ))
            .ToListAsync(ct);
    }

    public async Task<SurgeryDetailDto> AddRatingAsync(
        Guid callerId,
        Guid surgeryId,
        CreateRatingDto dto,
        CancellationToken ct = default
    )
    {
        if (dto.Stars is < 1 or > 5)
            throw new BadRequestException("Stars must be between 1 and 5.");

        IQueryable<Surgery> visible = await VisibleQueryAsync(callerId, ct);
        Surgery surgery =
            await visible.FirstOrDefaultAsync(s => s.Id == surgeryId, ct)
            ?? throw new NotFoundException("Surgery not found.");

        if (surgery.Status != SurgeryStatus.Completed)
            throw new ConflictException("Only a completed surgery can be rated.");

        bool alreadyRated = await unitOfWork
            .Repository<SurgeryRating>()
            .Query()
            .AnyAsync(r => r.SurgeryId == surgeryId && r.ReviewerId == callerId, ct);
        if (alreadyRated)
            throw new ConflictException("You have already rated this surgery.");

        await unitOfWork
            .Repository<SurgeryRating>()
            .AddAsync(
                new SurgeryRating
                {
                    Id = Guid.NewGuid(),
                    SurgeryId = surgeryId,
                    ReviewerId = callerId,
                    Stars = dto.Stars,
                    Comment = dto.Comment,
                }
            );
        await unitOfWork.CompleteAsync();

        // The average is denormalised on the surgery so the list and the details screen agree.
        var stars = await unitOfWork
            .Repository<SurgeryRating>()
            .Query()
            .Where(r => r.SurgeryId == surgeryId)
            .Select(r => (int)r.Stars)
            .ToListAsync(ct);

        surgery = await unitOfWork
            .Repository<Surgery>()
            .Query()
            .FirstAsync(s => s.Id == surgeryId, ct);
        surgery.RatingCount = stars.Count;
        surgery.AverageRating = stars.Count == 0 ? 0 : Math.Round((decimal)stars.Average(), 2);
        unitOfWork.Repository<Surgery>().Update(surgery);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Insert,
                nameof(SurgeryRating),
                surgeryId.ToString(),
                NewValues: new { dto.Stars, dto.Comment },
                ActorUserId: callerId
            ),
            ct
        );

        return await GetAsync(callerId, surgeryId, ct);
    }


    public async Task<SurgeryDetailDto> UpdateRatingAsync(
        Guid callerId,
        Guid surgeryId,
        Guid ratingId,
        UpdateRatingDto dto,
        CancellationToken ct = default
    )
    {
        if (dto.Stars is < 1 or > 5)
            throw new BadRequestException("Stars must be between 1 and 5.");

        SurgeryRating rating = await LoadOwnRatingAsync(callerId, surgeryId, ratingId, ct);
        rating.Stars = dto.Stars;
        rating.Comment = dto.Comment;
        unitOfWork.Repository<SurgeryRating>().Update(rating);
        await unitOfWork.CompleteAsync();

        await RecomputeRatingAsync(surgeryId, ct);
        return await GetAsync(callerId, surgeryId, ct);
    }

    public async Task<SurgeryDetailDto> DeleteRatingAsync(
        Guid callerId,
        Guid surgeryId,
        Guid ratingId,
        CancellationToken ct = default
    )
    {
        SurgeryRating rating = await LoadOwnRatingAsync(callerId, surgeryId, ratingId, ct);
        unitOfWork.Repository<SurgeryRating>().Delete(rating);
        await unitOfWork.CompleteAsync();

        await RecomputeRatingAsync(surgeryId, ct);
        return await GetAsync(callerId, surgeryId, ct);
    }

    /// <summary>A rating is the reviewer's own row: nobody edits or deletes someone else's.</summary>
    private async Task<SurgeryRating> LoadOwnRatingAsync(
        Guid callerId,
        Guid surgeryId,
        Guid ratingId,
        CancellationToken ct
    )
    {
        SurgeryRating rating =
            await unitOfWork
                .Repository<SurgeryRating>()
                .Query()
                .FirstOrDefaultAsync(r => r.Id == ratingId && r.SurgeryId == surgeryId, ct)
            ?? throw new NotFoundException("Rating not found.");

        if (rating.ReviewerId != callerId)
            throw new ForbiddenException("A rating belongs to the person who wrote it.");

        return rating;
    }

    private async Task RecomputeRatingAsync(Guid surgeryId, CancellationToken ct)
    {
        List<int> stars = await unitOfWork
            .Repository<SurgeryRating>()
            .Query()
            .Where(r => r.SurgeryId == surgeryId)
            .Select(r => (int)r.Stars)
            .ToListAsync(ct);

        Surgery surgery = await unitOfWork
            .Repository<Surgery>()
            .Query()
            .FirstAsync(s => s.Id == surgeryId, ct);
        surgery.RatingCount = stars.Count;
        surgery.AverageRating = stars.Count == 0 ? 0 : Math.Round((decimal)stars.Average(), 2);
        unitOfWork.Repository<Surgery>().Update(surgery);
        await unitOfWork.CompleteAsync();
    }

    public async Task<SurgeryDetailDto> ReplaceEquipmentAsync(
        Guid callerId,
        Guid surgeryId,
        ReplaceSurgeryEquipmentDto dto,
        CancellationToken ct = default
    )
    {
        Surgery surgery = await LoadForWriteAsync(callerId, surgeryId, ct);

        if (surgery.Status == SurgeryStatus.Completed)
            throw new ConflictException("A completed surgery cannot be edited.");

        await ReplaceEquipmentAsync(surgery, dto.Items, ct);
        unitOfWork.Repository<Surgery>().Update(surgery);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Update,
                nameof(Surgery),
                surgery.Id.ToString(),
                NewValues: new
                {
                    Equipment = surgery
                        .EquipmentAssignments.Select(e => new
                        {
                            e.SurgicalEquipmentId,
                            e.Quantity,
                        })
                        .ToList(),
                },
                ActorUserId: callerId
            ),
            ct
        );

        return await GetAsync(callerId, surgery.Id, ct);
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
                // The equipment rows are replaced on save; without them loaded the update would
                // insert duplicates of rows it cannot see and break the composite key.
                .Include(s => s.EquipmentAssignments)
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

        // Duplicate ids are folded into one row per equipment item, which is what the composite
        // key (surgery, equipment) allows.
        List<SurgeryEquipmentInputDto> wanted = (inputs ?? Array.Empty<SurgeryEquipmentInputDto>())
            .GroupBy(input => input.SurgicalEquipmentId)
            .Select(group => new SurgeryEquipmentInputDto(group.Key, group.Sum(input => input.Quantity)))
            .ToList();

        foreach (SurgeryEquipmentInputDto input in wanted)
        {
            if (input.Quantity < 1)
                throw new BadRequestException("Equipment quantity must be at least 1.");
        }

        if (wanted.Count > 0)
        {
            List<int> ids = wanted.Select(input => input.SurgicalEquipmentId).ToList();
            int known = await unitOfWork
                .Repository<SurgicalEquipment>()
                .Query()
                .CountAsync(equipment => ids.Contains(equipment.Id), ct);
            if (known != ids.Count)
                throw new BadRequestException("One of the equipment ids does not exist.");
        }

        // Deleting a row and re-inserting the same key in one SaveChanges is ordered as an insert
        // first, which the composite primary key rejects. Kept rows are updated in place instead.
        foreach (SurgeryEquipmentAssignment existing in surgery.EquipmentAssignments.ToList())
        {
            SurgeryEquipmentInputDto? match = wanted.FirstOrDefault(
                input => input.SurgicalEquipmentId == existing.SurgicalEquipmentId
            );
            if (match is null)
            {
                repository.Delete(existing);
                surgery.EquipmentAssignments.Remove(existing);
            }
            else
            {
                existing.Quantity = match.Quantity;
            }
        }

        foreach (SurgeryEquipmentInputDto input in wanted)
        {
            if (surgery.EquipmentAssignments.Any(existing => existing.SurgicalEquipmentId == input.SurgicalEquipmentId))
                continue;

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


    public async Task<IReadOnlyList<ParticipationRequestDto>> ListRequestsAsync(
        Guid callerId,
        Guid surgeryId,
        CancellationToken ct = default
    )
    {
        Surgery surgery = await LoadForWriteAsync(callerId, surgeryId, ct);

        return await unitOfWork
            .Repository<SurgeryParticipationRequest>()
            .Query()
            .AsNoTracking()
            .Where(r => r.SurgeryId == surgery.Id)
            .OrderBy(r => r.CreatedAt)
            .Select(r => new ParticipationRequestDto(
                r.Id,
                r.SurgeryId,
                r.TraineeId,
                r.Trainee.FirstName + " " + r.Trainee.LastName,
                r.RequestedSurgicalRoleId,
                r.RequestedSurgicalRole.Name,
                r.Status.ToString(),
                r.ApplicantNotes,
                r.RejectionReason,
                r.CreatedAt,
                r.ReviewedAt
            ))
            .ToListAsync(ct);
    }

    public async Task<ParticipationRequestDto> CreateRequestAsync(
        Guid callerId,
        Guid surgeryId,
        CreateParticipationRequestDto dto,
        CancellationToken ct = default
    )
    {
        Surgery surgery =
            await unitOfWork
                .Repository<Surgery>()
                .Query()
                // The equipment rows are replaced on save; without them loaded the update would
                // insert duplicates of rows it cannot see and break the composite key.
                .Include(s => s.EquipmentAssignments)
                .FirstOrDefaultAsync(s => s.Id == surgeryId && !s.IsDeleted, ct)
            ?? throw new NotFoundException("Surgery not found.");

        if (surgery.Status != SurgeryStatus.Scheduled)
            throw new ConflictException("Only a scheduled surgery takes participation requests.");

        if (surgery.OpenSlotsCount <= 0)
            throw new ConflictException("This surgery has no open slots left.");

        if (surgery.LeadSurgeonId == callerId)
            throw new BadRequestException("The lead surgeon cannot request a slot on their own surgery.");

        bool alreadyOnTeam = await unitOfWork
            .Repository<SurgeryTeamMember>()
            .Query()
            .AnyAsync(
                m =>
                    m.SurgeryId == surgery.Id
                    && m.DoctorId == callerId
                    && m.ParticipationStatus != ParticipationStatus.Declined,
                ct
            );
        if (alreadyOnTeam)
            throw new ConflictException("You are already on this surgery's team.");

        bool pendingExists = await unitOfWork
            .Repository<SurgeryParticipationRequest>()
            .Query()
            .AnyAsync(
                r =>
                    r.SurgeryId == surgery.Id
                    && r.TraineeId == callerId
                    && r.Status == ParticipationRequestStatus.Pending,
                ct
            );
        if (pendingExists)
            throw new ConflictException("You already have a pending request for this surgery.");

        bool roleExists = await unitOfWork
            .Repository<SurgicalRole>()
            .Query()
            .AnyAsync(r => r.Id == dto.SurgicalRoleId, ct);
        if (!roleExists)
            throw new BadRequestException("The requested surgical role does not exist.");

        var request = new SurgeryParticipationRequest
        {
            Id = Guid.NewGuid(),
            SurgeryId = surgery.Id,
            TraineeId = callerId,
            ConsultantId = surgery.LeadSurgeonId,
            RequestedSurgicalRoleId = dto.SurgicalRoleId,
            Status = ParticipationRequestStatus.Pending,
            ApplicantNotes = dto.ApplicantNotes,
        };

        await unitOfWork.Repository<SurgeryParticipationRequest>().AddAsync(request);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Insert,
                nameof(SurgeryParticipationRequest),
                request.Id.ToString(),
                NewValues: new { request.SurgeryId, request.TraineeId, request.RequestedSurgicalRoleId },
                ActorUserId: callerId
            ),
            ct
        );

        return await LoadRequestAsync(surgery.Id, request.Id, ct);
    }

    public async Task<ParticipationRequestDto> DecideRequestAsync(
        Guid callerId,
        Guid surgeryId,
        Guid requestId,
        DecideParticipationRequestDto dto,
        CancellationToken ct = default
    )
    {
        Surgery surgery = await LoadForWriteAsync(callerId, surgeryId, ct);

        SurgeryParticipationRequest request =
            await unitOfWork
                .Repository<SurgeryParticipationRequest>()
                .Query()
                .FirstOrDefaultAsync(r => r.Id == requestId && r.SurgeryId == surgery.Id, ct)
            ?? throw new NotFoundException("Participation request not found.");

        if (request.Status != ParticipationRequestStatus.Pending)
            throw new ConflictException("That request has already been decided.");

        if (!dto.Approve && string.IsNullOrWhiteSpace(dto.RejectionReason))
            throw new BadRequestException("A rejection needs a reason.");

        if (dto.Approve)
        {
            if (surgery.ApprovedTeamCount >= surgery.TotalSlots)
                throw new ConflictException("This surgery has no open slots left.");

            request.Status = ParticipationRequestStatus.Approved;
            request.ReviewedAt = DateTimeOffset.UtcNow;
            surgery.ApprovedTeamCount += 1;

            await unitOfWork
                .Repository<SurgeryTeamMember>()
                .AddAsync(
                    new SurgeryTeamMember
                    {
                        Id = Guid.NewGuid(),
                        SurgeryId = surgery.Id,
                        DoctorId = request.TraineeId,
                        SurgicalRoleId = request.RequestedSurgicalRoleId,
                        ParticipationStatus = ParticipationStatus.Approved,
                        Notes = request.ApplicantNotes,
                        JoinedAt = DateTimeOffset.UtcNow,
                    }
                );

            unitOfWork.Repository<Surgery>().Update(surgery);
        }
        else
        {
            request.Status = ParticipationRequestStatus.Rejected;
            request.RejectionReason = dto.RejectionReason;
            request.ReviewedAt = DateTimeOffset.UtcNow;
        }

        unitOfWork.Repository<SurgeryParticipationRequest>().Update(request);
        await unitOfWork.CompleteAsync();

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                dto.Approve ? AuditAction.Approve : AuditAction.Reject,
                nameof(SurgeryParticipationRequest),
                request.Id.ToString(),
                NewValues: new
                {
                    request.SurgeryId,
                    request.TraineeId,
                    Status = request.Status.ToString(),
                    request.RejectionReason,
                },
                ActorUserId: callerId
            ),
            ct
        );

        return await LoadRequestAsync(surgery.Id, request.Id, ct);
    }

    private async Task<ParticipationRequestDto> LoadRequestAsync(
        Guid surgeryId,
        Guid requestId,
        CancellationToken ct
    )
    {
        ParticipationRequestDto? request = await unitOfWork
            .Repository<SurgeryParticipationRequest>()
            .Query()
            .AsNoTracking()
            .Where(r => r.SurgeryId == surgeryId && r.Id == requestId)
            .Select(r => new ParticipationRequestDto(
                r.Id,
                r.SurgeryId,
                r.TraineeId,
                r.Trainee.FirstName + " " + r.Trainee.LastName,
                r.RequestedSurgicalRoleId,
                r.RequestedSurgicalRole.Name,
                r.Status.ToString(),
                r.ApplicantNotes,
                r.RejectionReason,
                r.CreatedAt,
                r.ReviewedAt
            ))
            .FirstOrDefaultAsync(ct);

        return request ?? throw new NotFoundException("Participation request not found.");
    }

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
                // The two name columns, not the surgeon entity: projecting the whole User dragged
                // every column of it - password hash included - into each row of the list.
                LeadSurgeonFirstName = s.LeadSurgeon == null ? null : s.LeadSurgeon.FirstName,
                LeadSurgeonLastName = s.LeadSurgeon == null ? null : s.LeadSurgeon.LastName,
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
                FullName(s.LeadSurgeonFirstName, s.LeadSurgeonLastName),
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

    private static string FullName(string? firstName, string? lastName)
    {
        string name = $"{firstName} {lastName}".Trim();
        return name.Length == 0 ? "Unknown" : name;
    }
}
