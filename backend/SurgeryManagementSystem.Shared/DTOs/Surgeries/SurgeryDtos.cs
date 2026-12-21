namespace SurgeryManagementSystem.Shared.DTOs.Surgeries;

/// <summary>
/// The filters the surgery list screen sends. <see cref="MineOnly"/> is the "my surgeries" toggle;
/// without it the list is every surgery the caller may see.
/// </summary>
public record SurgeryListQuery(
    string? Search = null,
    string? Status = null,
    bool MineOnly = false,
    int? AffiliationId = null,
    DateTimeOffset? From = null,
    DateTimeOffset? To = null,
    int Page = 1,
    int PageSize = 20
);

/// <summary>One row of the surgery list.</summary>
public record SurgerySummaryDto(
    Guid Id,
    string Title,
    string Status,
    DateTimeOffset ScheduledStartAt,
    DateTimeOffset ScheduledEndAt,
    string AffiliationName,
    string DepartmentName,
    string ProcedureTypeName,
    string LeadSurgeonName,
    int TotalSlots,
    int ApprovedTeamCount,
    int OpenSlotsCount,
    string CptCode,
    string IcdCode
);

public record SurgeryTeamMemberDto(
    Guid Id,
    Guid DoctorId,
    string DoctorName,
    string SurgicalRoleName,
    string ParticipationStatus,
    DateTimeOffset JoinedAt
);

public record SurgeryOutcomeDto(
    int SurgicalTimeMinutes,
    string Outcome,
    string DischargeStatus,
    DateTimeOffset? DischargedAt,
    IReadOnlyList<string> Complications,
    string? ComplicationNotes,
    string? CaseNotes,
    string RecordedByName,
    DateTimeOffset UpdatedAt
);

public record SurgeryEquipmentDto(int SurgicalEquipmentId, string Name, int Quantity);

/// <summary>The surgery details screen.</summary>
public record SurgeryDetailDto(
    Guid Id,
    string Title,
    string Status,
    DateTimeOffset ScheduledStartAt,
    DateTimeOffset ScheduledEndAt,
    int AffiliationId,
    string AffiliationName,
    int DepartmentId,
    string DepartmentName,
    int ProcedureTypeId,
    string ProcedureTypeName,
    Guid LeadSurgeonId,
    string LeadSurgeonName,
    string CptCode,
    string IcdCode,
    int? EstimatedBloodLossMl,
    string? BloodProductsUsed,
    string? PatientReferenceCode,
    decimal? PatientBmi,
    IReadOnlyList<string> PatientComorbidities,
    string? PrimaryDiagnosis,
    int TotalSlots,
    int ApprovedTeamCount,
    int OpenSlotsCount,
    decimal AverageRating,
    int RatingCount,
    IReadOnlyList<SurgeryTeamMemberDto> Team,
    SurgeryOutcomeDto? Outcome,
    IReadOnlyList<SurgeryEquipmentDto> Equipment,
    int PendingRequestCount,
    uint RowVersion,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt
);

/// <summary>Everything the edit form needs, in one round trip.</summary>
public record SurgeryFormDto(
    Guid Id,
    string Title,
    int AffiliationId,
    int DepartmentId,
    int ProcedureTypeId,
    Guid LeadSurgeonId,
    DateTimeOffset ScheduledStartAt,
    DateTimeOffset ScheduledEndAt,
    int TotalSlots,
    string CptCode,
    string IcdCode,
    int? EstimatedBloodLossMl,
    string? BloodProductsUsed,
    string? PatientReferenceCode,
    decimal? PatientBmi,
    IReadOnlyList<string> PatientComorbidities,
    string? PrimaryDiagnosis,
    IReadOnlyList<SurgeryEquipmentDto> Equipment,
    uint RowVersion
);

public record SurgeryEquipmentInputDto(int SurgicalEquipmentId, int Quantity);

/// <summary>POST /api/surgeries.</summary>
public record CreateSurgeryDto
{
    [System.ComponentModel.DataAnnotations.Required]
    [System.ComponentModel.DataAnnotations.MaxLength(150)]
    public required string Title { get; init; }

    public int AffiliationId { get; init; }
    public int DepartmentId { get; init; }
    public int ProcedureTypeId { get; init; }
    public Guid LeadSurgeonId { get; init; }

    public DateTimeOffset ScheduledStartAt { get; init; }
    public DateTimeOffset ScheduledEndAt { get; init; }

    public int TotalSlots { get; init; } = 1;
    public string CptCode { get; init; } = string.Empty;
    public string IcdCode { get; init; } = string.Empty;
    public int? EstimatedBloodLossMl { get; init; }
    public string? BloodProductsUsed { get; init; }
    public string? PatientReferenceCode { get; init; }
    public decimal? PatientBmi { get; init; }
    public IReadOnlyList<string>? PatientComorbidities { get; init; }
    public string? PrimaryDiagnosis { get; init; }
    public IReadOnlyList<SurgeryEquipmentInputDto>? Equipment { get; init; }
}

/// <summary>PUT /api/surgeries/{id}. RowVersion is the xmin the client last read.</summary>
public record UpdateSurgeryDto
{
    [System.ComponentModel.DataAnnotations.Required]
    [System.ComponentModel.DataAnnotations.MaxLength(150)]
    public required string Title { get; init; }

    public int AffiliationId { get; init; }
    public int DepartmentId { get; init; }
    public int ProcedureTypeId { get; init; }
    public Guid LeadSurgeonId { get; init; }

    public DateTimeOffset ScheduledStartAt { get; init; }
    public DateTimeOffset ScheduledEndAt { get; init; }

    public int TotalSlots { get; init; } = 1;
    public string CptCode { get; init; } = string.Empty;
    public string IcdCode { get; init; } = string.Empty;
    public int? EstimatedBloodLossMl { get; init; }
    public string? BloodProductsUsed { get; init; }
    public string? PatientReferenceCode { get; init; }
    public decimal? PatientBmi { get; init; }
    public IReadOnlyList<string>? PatientComorbidities { get; init; }
    public string? PrimaryDiagnosis { get; init; }
    public IReadOnlyList<SurgeryEquipmentInputDto>? Equipment { get; init; }

    /// <summary>Required: a stale value is a 409, never a silent last-write-wins.</summary>
    public uint RowVersion { get; init; }
}

/// <summary>POST /api/surgeries/{id}/outcome. Completes the surgery in the same transaction.</summary>
public record RecordOutcomeDto
{
    public int SurgicalTimeMinutes { get; init; }
    public string Outcome { get; init; } = string.Empty;
    public string DischargeStatus { get; init; } = string.Empty;
    public DateTimeOffset? DischargedAt { get; init; }
    public IReadOnlyList<string>? Complications { get; init; }
    public string? ComplicationNotes { get; init; }
    public string? CaseNotes { get; init; }
}

public record ParticipationRequestDto(
    Guid Id,
    Guid SurgeryId,
    Guid TraineeId,
    string TraineeName,
    int RequestedSurgicalRoleId,
    string RequestedSurgicalRoleName,
    string Status,
    string? ApplicantNotes,
    string? RejectionReason,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReviewedAt
);

/// <summary>POST /api/surgeries/{id}/participation-requests, from the trainee.</summary>
public record CreateParticipationRequestDto
{
    public int SurgicalRoleId { get; init; }
    public string? ApplicantNotes { get; init; }
}

/// <summary>PATCH /api/surgeries/{id}/participation-requests/{requestId}, from the lead.</summary>
public record DecideParticipationRequestDto
{
    public bool Approve { get; init; }
    public string? RejectionReason { get; init; }
}

public record RatingDto(
    Guid Id,
    Guid ReviewerId,
    string ReviewerName,
    short Stars,
    string? Comment,
    DateTimeOffset CreatedAt
);

/// <summary>POST /api/surgeries/{id}/ratings.</summary>
public record CreateRatingDto
{
    public short Stars { get; init; }
    public string? Comment { get; init; }
}

/// <summary>PATCH /api/surgeries/{id}/ratings/{ratingId}.</summary>
public record UpdateRatingDto
{
    public short Stars { get; init; }
    public string? Comment { get; init; }
}

/// <summary>PUT /api/surgeries/{id}/equipment: the whole set, replaced.</summary>
public record ReplaceSurgeryEquipmentDto
{
    public IReadOnlyList<SurgeryEquipmentInputDto>? Items { get; init; }
}
