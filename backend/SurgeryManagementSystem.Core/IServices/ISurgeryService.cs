using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Surgeries;

namespace SurgeryManagementSystem.Core.IServices;

/// <summary>
/// The surgeries API. Every method takes the caller's id: visibility is a rule of the domain, not of
/// the controller, and a surgery the caller may not see answers 404 rather than 403 so the API never
/// confirms that a surgery exists to someone who cannot open it.
/// </summary>
public interface ISurgeryService
{
    Task<PagedResult<SurgerySummaryDto>> ListAsync(
        Guid callerId,
        SurgeryListQuery query,
        CancellationToken ct = default
    );

    Task<SurgeryDetailDto> GetAsync(Guid callerId, Guid surgeryId, CancellationToken ct = default);

    Task<SurgeryFormDto> GetFormAsync(
        Guid callerId,
        Guid surgeryId,
        CancellationToken ct = default
    );

    Task<SurgeryDetailDto> CreateAsync(
        Guid callerId,
        CreateSurgeryDto dto,
        CancellationToken ct = default
    );

    Task<SurgeryDetailDto> UpdateAsync(
        Guid callerId,
        Guid surgeryId,
        UpdateSurgeryDto dto,
        CancellationToken ct = default
    );

    Task DeleteAsync(Guid callerId, Guid surgeryId, CancellationToken ct = default);

    Task<SurgeryDetailDto> RecordOutcomeAsync(
        Guid callerId,
        Guid surgeryId,
        RecordOutcomeDto dto,
        CancellationToken ct = default
    );

    Task<IReadOnlyList<ParticipationRequestDto>> ListRequestsAsync(
        Guid callerId,
        Guid surgeryId,
        CancellationToken ct = default
    );

    Task<ParticipationRequestDto> CreateRequestAsync(
        Guid callerId,
        Guid surgeryId,
        CreateParticipationRequestDto dto,
        CancellationToken ct = default
    );

    Task<ParticipationRequestDto> DecideRequestAsync(
        Guid callerId,
        Guid surgeryId,
        Guid requestId,
        DecideParticipationRequestDto dto,
        CancellationToken ct = default
    );

    Task<IReadOnlyList<RatingDto>> ListRatingsAsync(
        Guid callerId,
        Guid surgeryId,
        CancellationToken ct = default
    );

    Task<SurgeryDetailDto> AddRatingAsync(
        Guid callerId,
        Guid surgeryId,
        CreateRatingDto dto,
        CancellationToken ct = default
    );

    Task<SurgeryDetailDto> UpdateRatingAsync(
        Guid callerId,
        Guid surgeryId,
        Guid ratingId,
        UpdateRatingDto dto,
        CancellationToken ct = default
    );

    Task<SurgeryDetailDto> DeleteRatingAsync(
        Guid callerId,
        Guid surgeryId,
        Guid ratingId,
        CancellationToken ct = default
    );

    Task<SurgeryDetailDto> ReplaceEquipmentAsync(
        Guid callerId,
        Guid surgeryId,
        ReplaceSurgeryEquipmentDto dto,
        CancellationToken ct = default
    );

    Task<PagedResult<SurgerySummaryDto>> OpenSlotsAsync(
        Guid callerId,
        int page,
        int pageSize,
        CancellationToken ct = default
    );
}
