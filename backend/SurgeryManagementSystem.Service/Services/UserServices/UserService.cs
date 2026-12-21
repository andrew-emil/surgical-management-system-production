using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Auth;
using SurgeryManagementSystem.Shared.DTOs.Roles;
using SurgeryManagementSystem.Shared.DTOs.Users;
using SurgeryManagementSystem.Shared.Exceptions;
using SurgeryManagementSystem.Shared.Helpers;

namespace SurgeryManagementSystem.Service.Services.UserServices;

public class UserService(
    IUnitOfWork unitOfWork,
    IPasswordService passwordService,
    ITokenService tokenService,
    IPermissionProvider permissionProvider,
    IImageStore imageStore
) : IUserService
{
    public async Task<UserProfileDto> GetUserProfileAsync(
        Guid userId,
        CancellationToken ct = default
    )
    {
        User user = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Include(u => u.Role)
            .Include(u => u.Department)
            .Include(u => u.Affiliation)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct)
            ?? throw new NotFoundException("User not found");

        return MapToProfile(user);
    }

    public async Task<UpdateAccountResponseDto> UpdateAccountAsync(
        Guid userId,
        UpdateAccountDto dto,
        CancellationToken ct = default
    )
    {
        var userRepo = unitOfWork.Repository<User>();
        User user = await userRepo
            .Query()
            .Include(u => u.Role)
            .Include(u => u.Department)
            .Include(u => u.Affiliation)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct)
            ?? throw new NotFoundException("User not found");

        if (!string.IsNullOrWhiteSpace(dto.NewPassword))
        {
            if (string.IsNullOrWhiteSpace(dto.OldPassword))
                throw new BadRequestException("Current password is required to set a new password");

            if (!passwordService.Verify(dto.OldPassword, user.PasswordHash))
                throw new UnauthorizedException("Invalid credentials");

            user.PasswordHash = passwordService.Hash(dto.NewPassword);
            user.TokenVersion++;

            DateTimeOffset utcNow = DateTimeOffset.UtcNow;
            List<RefreshToken> activeTokens = await unitOfWork
                .Repository<RefreshToken>()
                .Query()
                .Where(rt => rt.UserId == userId && rt.RevokedAt == null)
                .ToListAsync(ct);

            foreach (RefreshToken token in activeTokens)
            {
                token.RevokedAt = utcNow;
                token.RevocationReason = RefreshTokenRevocationReason.PasswordChanged;
            }
        }

        if (dto.FirstName is not null)
        {
            string firstName = dto.FirstName.Trim();
            if (string.IsNullOrWhiteSpace(firstName))
                throw new BadRequestException("First name cannot be empty");
            user.FirstName = firstName;
        }

        if (dto.LastName is not null)
        {
            string lastName = dto.LastName.Trim();
            if (string.IsNullOrWhiteSpace(lastName))
                throw new BadRequestException("Last name cannot be empty");
            user.LastName = lastName;
        }

        if (dto.Email is not null)
        {
            string email = dto.Email.Trim();
            if (string.IsNullOrWhiteSpace(email))
                throw new BadRequestException("Email cannot be empty");

            if (!email.Equals(user.Email, StringComparison.OrdinalIgnoreCase))
            {
                bool emailInUse = await userRepo
                    .Query()
                    .AnyAsync(
                        u => u.Id != userId && !u.IsDeleted && u.Email.ToLower() == email.ToLower(),
                        ct
                    );

                if (emailInUse)
                    throw new ConflictException("Email is already in use");

                user.Email = email;
            }
        }

        if (dto.PhoneNumber is not null)
        {
            string phoneNumber = dto.PhoneNumber.Trim();
            if (string.IsNullOrWhiteSpace(phoneNumber))
                throw new BadRequestException("Phone number cannot be empty");

            if (phoneNumber != user.PhoneNumber)
            {
                bool phoneInUse = await userRepo
                    .Query()
                    .AnyAsync(
                        u => u.Id != userId && !u.IsDeleted && u.PhoneNumber == phoneNumber,
                        ct
                    );

                if (phoneInUse)
                    throw new ConflictException("Phone number is already in use");

                user.PhoneNumber = phoneNumber;
            }
        }

        if (dto.Avatar is not null)
        {
            try
            {
                _ = ImageValidator.Validate(dto.Avatar);
            }
            catch (ArgumentException ex)
            {
                throw new BadRequestException(ex.Message);
            }

            await using Stream stream = dto.Avatar.OpenReadStream();
            StoredImage stored = await imageStore.UploadAsync(
                stream,
                dto.Avatar.FileName,
                "avatars",
                ct
            );
            user.AvatarUrl = stored.Url;
        }

        await unitOfWork.CompleteAsync();

        var permissions = await permissionProvider.GetPermissionCodesAsync(user.RoleId, ct);
        AccessTokenResult accessToken = tokenService.GenerateAccessToken(user, permissions);
        return new UpdateAccountResponseDto(
            MapToProfile(user),
            accessToken.Token,
            accessToken.ExpiresAt
        );
    }

    public async Task DeleteAccountAsync(Guid userId, CancellationToken ct = default)
    {
        var userRepo = unitOfWork.Repository<User>();
        User user = await userRepo
            .Query()
            .FirstOrDefaultAsync(
                u => u.Id == userId && !u.IsDeleted && u.AccountStatus == AccountStatus.Active,
                ct
            ) ?? throw new NotFoundException("User not found");

        DateTimeOffset utcNow = DateTimeOffset.UtcNow;

        List<RefreshToken> activeTokens = await unitOfWork
            .Repository<RefreshToken>()
            .Query()
            .Where(rt => rt.UserId == userId && rt.RevokedAt == null)
            .ToListAsync(ct);

        foreach (RefreshToken token in activeTokens)
        {
            token.RevokedAt = utcNow;
            token.RevocationReason = RefreshTokenRevocationReason.AccountDeactivated;
        }

        List<SurgeryParticipationRequest> pendingRequests = await unitOfWork
            .Repository<SurgeryParticipationRequest>()
            .Query()
            .Where(r =>
                r.TraineeId == userId && r.Status == ParticipationRequestStatus.Pending
            )
            .ToListAsync(ct);

        foreach (SurgeryParticipationRequest request in pendingRequests)
        {
            request.Status = ParticipationRequestStatus.Cancelled;
            request.ReviewedAt = utcNow;
        }

        user.AccountStatus = AccountStatus.Inactive;
        user.TokenVersion++;
        userRepo.Delete(user);

        await unitOfWork.CompleteAsync();
    }

    public async Task<IReadOnlyList<UserTrainingProgressDto>> GetTrainingProgressAsync(
        Guid userId,
        CancellationToken ct = default
    )
    {
        User user = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Include(u => u.Role)
                .ThenInclude(r => r!.TrainingRequirements)
                    .ThenInclude(tr => tr.ProcedureType)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct)
            ?? throw new NotFoundException("User not found");

        List<UserProcedureProgress> progressRecords = await unitOfWork
            .Repository<UserProcedureProgress>()
            .Query()
            .AsNoTracking()
            .Include(p => p.ProcedureType)
            .Where(p => p.UserId == userId)
            .ToListAsync(ct);

        Dictionary<int, UserProcedureProgress> progressByProcedure =
            progressRecords.ToDictionary(p => p.ProcedureTypeId);

        List<UserTrainingProgressDto> results = [];
        HashSet<int> coveredProcedures = [];

        if (user.Role is not null)
        {
            foreach (RoleTrainingRequirement req in user.Role.TrainingRequirements)
            {
                coveredProcedures.Add(req.ProcedureTypeId);
                progressByProcedure.TryGetValue(
                    req.ProcedureTypeId,
                    out UserProcedureProgress? progress
                );

                int completed = progress?.CompletedCount ?? 0;
                int required = req.RequiredCount;
                int remaining = Math.Max(required - completed, 0);
                decimal percentage = required > 0
                    ? Math.Min(Math.Round((decimal)completed / required * 100m, 2), 100m)
                    : (completed > 0 ? 100m : 0m);

                results.Add(
                    new UserTrainingProgressDto(
                        req.ProcedureTypeId,
                        req.ProcedureType.Name,
                        req.ProcedureType.SupervisionCategory.ToString(),
                        completed,
                        required,
                        remaining,
                        percentage,
                        progress?.LastCompletedAt
                    )
                );
            }
        }

        foreach (UserProcedureProgress progress in progressRecords)
        {
            if (coveredProcedures.Contains(progress.ProcedureTypeId))
                continue;

            int completed = progress.CompletedCount;
            results.Add(
                new UserTrainingProgressDto(
                    progress.ProcedureTypeId,
                    progress.ProcedureType.Name,
                    progress.ProcedureType.SupervisionCategory.ToString(),
                    completed,
                    RequiredCount: 0,
                    RemainingCount: 0,
                    CompletionPercentage: completed > 0 ? 100m : 0m,
                    progress.LastCompletedAt
                )
            );
        }

        return results.OrderBy(r => r.ProcedureName).ToList();
    }

    public async Task<IReadOnlyList<RoleTrainingRequirementDto>> GetRoleRequirementsAsync(
        Guid userId,
        CancellationToken ct = default
    )
    {
        User user = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Include(u => u.Role)
                .ThenInclude(r => r!.ParentRole)
                    .ThenInclude(pr => pr!.TrainingRequirements)
                        .ThenInclude(tr => tr.ProcedureType)
            .Include(u => u.Role)
                .ThenInclude(r => r!.ParentRole)
                    .ThenInclude(pr => pr!.TrainingRequirements)
                        .ThenInclude(tr => tr.MinimumSurgicalRole)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct)
            ?? throw new NotFoundException("User not found");

        if (
            user.Role is null
            || user.Role.Name.Equals("Admin", StringComparison.OrdinalIgnoreCase)
            || user.Role.ParentRole is null
        )
        {
            return [];
        }

        return user.Role.ParentRole.TrainingRequirements
            .OrderBy(tr => tr.ProcedureTypeId)
            .Select(tr => new RoleTrainingRequirementDto(
                tr.Id,
                tr.ProcedureTypeId,
                tr.ProcedureType.Name,
                tr.ProcedureType.SupervisionCategory.ToString(),
                tr.MinimumSurgicalRoleId,
                tr.MinimumSurgicalRole?.Name,
                tr.RequiredCount
            ))
            .ToList();
    }

    public async Task<IReadOnlyList<PendingUserDto>> GetPendingRegistrationsAsync(
        CancellationToken ct = default
    ) =>
        await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => !u.IsDeleted && u.AccountStatus == AccountStatus.Pending)
            .OrderBy(u => u.CreatedAt)
            .Select(u => new PendingUserDto(
                u.Id,
                u.FirstName,
                u.LastName,
                u.Email,
                u.PhoneNumber,
                u.Role != null ? u.Role.Name : null,
                u.Department != null ? u.Department.Name : null,
                u.Affiliation != null ? u.Affiliation.Name : null,
                u.CreatedAt
            ))
            .ToListAsync(ct);

    public async Task ApproveRegistrationAsync(Guid userId, CancellationToken ct = default)
    {
        User user = await GetPendingUserAsync(userId, ct);

        user.AccountStatus = AccountStatus.Active;
        user.RejectionReason = null;
        user.UpdatedAt = DateTimeOffset.UtcNow;

        // A fresh approval must not inherit a lockout from attempts made while it was pending.
        user.FailedLoginAttempts = 0;
        user.LockoutEndAt = null;

        unitOfWork.Repository<User>().Update(user);
        await unitOfWork.CompleteAsync();
    }

    public async Task RejectRegistrationAsync(
        Guid userId,
        string? reason,
        CancellationToken ct = default
    )
    {
        User user = await GetPendingUserAsync(userId, ct);

        user.AccountStatus = AccountStatus.Rejected;
        user.RejectionReason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        user.UpdatedAt = DateTimeOffset.UtcNow;

        unitOfWork.Repository<User>().Update(user);
        await unitOfWork.CompleteAsync();
    }

    /// <summary>
    /// Only a pending registration can be approved or rejected: re-deciding an active or already
    /// rejected account would be a silent privilege change, so it is refused instead.
    /// </summary>
    private async Task<User> GetPendingUserAsync(Guid userId, CancellationToken ct)
    {
        User user =
            await unitOfWork
                .Repository<User>()
                .Query()
                .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct)
            ?? throw new NotFoundException("User not found");

        if (user.AccountStatus != AccountStatus.Pending)
            throw new ConflictException("This registration is not pending any more");

        return user;
    }

    private static UserProfileDto MapToProfile(User user) =>
        new(
            user.Id,
            user.FirstName,
            user.LastName,
            user.Email,
            user.PhoneNumber,
            user.AvatarUrl,
            user.AccountStatus.ToString(),
            user.Role?.Name,
            user.RoleId,
            user.Department is null || user.Department.IsDeleted
                ? null
                : new UserDepartmentDto(user.Department.Id, user.Department.Name),
            user.Affiliation is null || user.Affiliation.IsDeleted
                ? null
                : new UserAffiliationDto(
                    user.Affiliation.Id,
                    user.Affiliation.Name,
                    user.Affiliation.Address,
                    user.Affiliation.City,
                    user.Affiliation.Country,
                    user.Affiliation.LogoUrl
                ),
            user.TotalVerifiedProcedures,
            user.AveragePerformanceRating,
            user.LastLoginAt
        );
}
