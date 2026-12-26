using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Audit;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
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
    IImageStore imageStore,
    IAuditWriter auditWriter
) : IUserService
{
    public async Task<UserProfileDto> GetUserProfileAsync(
        Guid userId,
        CancellationToken ct = default
    )
    {
        // The profile's own fields. The entity version loaded the whole user row, password hash
        // included, plus every column of its role, department and affiliation, to fill this DTO.
        var profile = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => u.Id == userId && !u.IsDeleted)
            .Select(u => new
            {
                u.Id,
                u.FirstName,
                u.LastName,
                u.Email,
                u.PhoneNumber,
                u.AvatarUrl,
                u.AccountStatus,
                RoleName = u.Role == null ? null : u.Role.Name,
                u.RoleId,
                DepartmentId = u.Department == null ? (int?)null : u.Department.Id,
                DepartmentName = u.Department == null ? null : u.Department.Name,
                DepartmentIsDeleted = u.Department == null ? false : u.Department.IsDeleted,
                AffiliationId = u.Affiliation == null ? (int?)null : u.Affiliation.Id,
                AffiliationName = u.Affiliation == null ? null : u.Affiliation.Name,
                AffiliationAddress = u.Affiliation == null ? null : u.Affiliation.Address,
                AffiliationCity = u.Affiliation == null ? null : u.Affiliation.City,
                AffiliationCountry = u.Affiliation == null ? null : u.Affiliation.Country,
                AffiliationLogoUrl = u.Affiliation == null ? null : u.Affiliation.LogoUrl,
                AffiliationIsDeleted = u.Affiliation == null ? false : u.Affiliation.IsDeleted,
                u.TotalVerifiedProcedures,
                u.AveragePerformanceRating,
                u.LastLoginAt,
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("User not found");

        return new UserProfileDto(
            profile.Id,
            profile.FirstName,
            profile.LastName,
            profile.Email,
            profile.PhoneNumber,
            profile.AvatarUrl,
            profile.AccountStatus.ToString(),
            profile.RoleName,
            profile.RoleId,
            profile.DepartmentId is null || profile.DepartmentIsDeleted
                ? null
                : new UserDepartmentDto(profile.DepartmentId.Value, profile.DepartmentName ?? string.Empty),
            profile.AffiliationId is null || profile.AffiliationIsDeleted
                ? null
                : new UserAffiliationDto(
                    profile.AffiliationId.Value,
                    profile.AffiliationName ?? string.Empty,
                    profile.AffiliationAddress ?? string.Empty,
                    profile.AffiliationCity ?? string.Empty,
                    profile.AffiliationCountry ?? string.Empty,
                    profile.AffiliationLogoUrl
                ),
            profile.TotalVerifiedProcedures,
            profile.AveragePerformanceRating,
            profile.LastLoginAt
        );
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
        // Two projections: the user's role id (not the user row with its password hash), and the
        // progress counters with the procedure's two columns. SupervisionCategory stays the enum
        // and is named in memory, because it sits behind a value converter.
        var user = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => u.Id == userId && !u.IsDeleted)
            .Select(u => new { u.RoleId })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("User not found");

        var requirements = user.RoleId is null
            ? []
            : await unitOfWork
                .Repository<RoleTrainingRequirement>()
                .Query()
                .AsNoTracking()
                .Where(tr => tr.RoleId == user.RoleId)
                .OrderBy(tr => tr.Id)
                .Select(tr => new
                {
                    tr.ProcedureTypeId,
                    ProcedureName = tr.ProcedureType.Name,
                    tr.ProcedureType.SupervisionCategory,
                    tr.RequiredCount,
                })
                .ToListAsync(ct);

        var progressRecords = await unitOfWork
            .Repository<UserProcedureProgress>()
            .Query()
            .AsNoTracking()
            .Where(p => p.UserId == userId)
            .Select(p => new
            {
                p.ProcedureTypeId,
                ProcedureName = p.ProcedureType.Name,
                p.ProcedureType.SupervisionCategory,
                p.CompletedCount,
                p.LastCompletedAt,
            })
            .ToListAsync(ct);

        Dictionary<int, (int CompletedCount, DateTimeOffset? LastCompletedAt)> progressByProcedure =
            progressRecords.ToDictionary(
                p => p.ProcedureTypeId,
                p => (p.CompletedCount, p.LastCompletedAt)
            );

        List<UserTrainingProgressDto> results = [];
        HashSet<int> coveredProcedures = [];

        foreach (var req in requirements)
        {
            {
                coveredProcedures.Add(req.ProcedureTypeId);
                progressByProcedure.TryGetValue(
                    req.ProcedureTypeId,
                    out (int CompletedCount, DateTimeOffset? LastCompletedAt) progress
                );

                int completed = progress.CompletedCount;
                int required = req.RequiredCount;
                int remaining = Math.Max(required - completed, 0);
                decimal percentage = required > 0
                    ? Math.Min(Math.Round((decimal)completed / required * 100m, 2), 100m)
                    : (completed > 0 ? 100m : 0m);

                results.Add(
                    new UserTrainingProgressDto(
                        req.ProcedureTypeId,
                        req.ProcedureName,
                        req.SupervisionCategory.ToString(),
                        completed,
                        required,
                        remaining,
                        percentage,
                        progress.LastCompletedAt
                    )
                );
            }
        }

        foreach (var progress in progressRecords)
        {
            if (coveredProcedures.Contains(progress.ProcedureTypeId))
                continue;

            int completed = progress.CompletedCount;
            results.Add(
                new UserTrainingProgressDto(
                    progress.ProcedureTypeId,
                    progress.ProcedureName,
                    progress.SupervisionCategory.ToString(),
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
        // The caller's role name and its parent's id, then that parent role's requirements: the
        // user row and its whole role graph are not needed for either.
        var user = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => u.Id == userId && !u.IsDeleted)
            .Select(u => new
            {
                RoleName = u.Role == null ? null : u.Role.Name,
                ParentRoleId =
                    u.Role == null || u.Role.ParentRole == null ? (int?)null : u.Role.ParentRole.Id,
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("User not found");

        if (
            user.RoleName is null
            || user.RoleName.Equals("Admin", StringComparison.OrdinalIgnoreCase)
            || user.ParentRoleId is null
        )
        {
            return [];
        }

        var requirements = await unitOfWork
            .Repository<RoleTrainingRequirement>()
            .Query()
            .AsNoTracking()
            .Where(tr => tr.RoleId == user.ParentRoleId)
            .OrderBy(tr => tr.ProcedureTypeId)
            .Select(tr => new
            {
                tr.Id,
                tr.ProcedureTypeId,
                ProcedureName = tr.ProcedureType.Name,
                tr.ProcedureType.SupervisionCategory,
                tr.MinimumSurgicalRoleId,
                MinimumSurgicalRoleName =
                    tr.MinimumSurgicalRole == null ? null : tr.MinimumSurgicalRole.Name,
                tr.RequiredCount,
            })
            .ToListAsync(ct);

        return requirements
            .Select(tr => new RoleTrainingRequirementDto(
                tr.Id,
                tr.ProcedureTypeId,
                tr.ProcedureName,
                tr.SupervisionCategory.ToString(),
                tr.MinimumSurgicalRoleId,
                tr.MinimumSurgicalRoleName,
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
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Approve,
                nameof(User),
                user.Id.ToString(),
                OldValues: new { AccountStatus = AccountStatus.Pending.ToString() },
                NewValues: new { AccountStatus = user.AccountStatus.ToString() }
            ),
            ct
        );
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
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Reject,
                nameof(User),
                user.Id.ToString(),
                NewValues: new { AccountStatus = user.AccountStatus.ToString(), user.RejectionReason }
            ),
            ct
        );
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


    public async Task<PagedResult<AdminUserDto>> GetUsersAsync(
        int page,
        int pageSize,
        string? status,
        CancellationToken ct = default
    )
    {
        int requestedPage = page < 1 ? 1 : page;
        int requestedSize = pageSize < 1 ? 20 : pageSize > 100 ? 100 : pageSize;

        IQueryable<User> query = unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => !u.IsDeleted);

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (
                !Enum.TryParse(status.Trim(), ignoreCase: true, out AccountStatus parsed)
                || !Enum.IsDefined(parsed)
            )
            {
                string allowed = string.Join(", ", Enum.GetNames<AccountStatus>());
                throw new BadRequestException(
                    $"Account status \"{status}\" is not valid. Allowed values: {allowed}"
                );
            }

            query = query.Where(u => u.AccountStatus == parsed);
        }

        int totalCount = await query.CountAsync(ct);

        // The ten fields the admin list shows, not the user row and its three joins: the entity
        // version carried the password hash, token version, lockout state and timestamps of every
        // user plus every column of their role, department and affiliation. AccountStatus is
        // projected as the enum and named in memory, because it is behind a value converter.
        var rows = await query
            .OrderBy(u => u.FirstName)
            .ThenBy(u => u.LastName)
            .Skip((requestedPage - 1) * requestedSize)
            .Take(requestedSize)
            .Select(u => new
            {
                u.Id,
                u.FirstName,
                u.LastName,
                u.Email,
                u.PhoneNumber,
                RoleName = u.Role == null ? null : u.Role.Name,
                DepartmentName = u.Department == null ? null : u.Department.Name,
                DepartmentIsDeleted = u.Department == null ? false : u.Department.IsDeleted,
                AffiliationName = u.Affiliation == null ? null : u.Affiliation.Name,
                AffiliationIsDeleted = u.Affiliation == null ? false : u.Affiliation.IsDeleted,
                u.AccountStatus,
                u.LastLoginAt,
            })
            .ToListAsync(ct);

        int totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)requestedSize);

        return new PagedResult<AdminUserDto>(
            rows.Select(u => new AdminUserDto(
                    u.Id,
                    u.FirstName,
                    u.LastName,
                    $"{u.FirstName} {u.LastName}".Trim(),
                    u.Email,
                    u.PhoneNumber,
                    u.RoleName,
                    u.DepartmentIsDeleted ? null : u.DepartmentName,
                    u.AffiliationIsDeleted ? null : u.AffiliationName,
                    u.AccountStatus.ToString(),
                    u.LastLoginAt
                ))
                .ToList(),
            totalCount,
            requestedPage,
            requestedSize,
            totalPages
        );
    }

    public async Task<AdminUserDto> ChangeUserRoleAsync(
        Guid callerUserId,
        Guid targetUserId,
        int roleId,
        CancellationToken ct = default
    )
    {
        if (roleId <= 0)
            throw new BadRequestException("Invalid role ID");

        var userRepository = unitOfWork.Repository<User>();

        User caller =
            await userRepository
                .Query()
                .AsNoTracking()
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Id == callerUserId && !u.IsDeleted, ct)
            ?? throw new UnauthorizedException("Unauthorized");

        User target =
            await userRepository
                .Query()
                .Include(u => u.Role)
                .Include(u => u.Department)
                .Include(u => u.Affiliation)
                .FirstOrDefaultAsync(u => u.Id == targetUserId && !u.IsDeleted, ct)
            ?? throw new NotFoundException("User not found");

        Role role =
            await unitOfWork
                .Repository<Role>()
                .Query()
                .FirstOrDefaultAsync(r => r.Id == roleId, ct)
            ?? throw new NotFoundException("Role not found");

        if (target.Id == caller.Id)
            throw new BadRequestException("You cannot change your own role");

        // Lower HierarchyLevel means a more senior role. Only an Admin may grant a role at or above
        // their own level, so nobody can hand out their own rank or anything above it.
        bool callerIsAdmin = string.Equals(
            caller.Role?.Name,
            RoleNames.Admin,
            StringComparison.OrdinalIgnoreCase
        );

        if (!callerIsAdmin)
        {
            int callerLevel = caller.Role?.HierarchyLevel ?? int.MaxValue;
            if (role.HierarchyLevel <= callerLevel)
                throw new ForbiddenException(
                    $"You cannot grant the {role.Name} role, which is at or above your own level"
                );
        }

        if (target.RoleId == role.Id)
            return MapToAdminUser(target);

        string? previousRole = target.Role?.Name;

        target.RoleId = role.Id;
        target.Role = role;
        target.UpdatedAt = DateTimeOffset.UtcNow;
        // The next token carries the new permissions; the old one stops working here.
        target.TokenVersion++;

        userRepository.Update(target);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Update,
                nameof(User),
                target.Id.ToString(),
                OldValues: new { Role = previousRole },
                NewValues: new { Role = role.Name }
            ),
            ct
        );
        await unitOfWork.CompleteAsync();

        return MapToAdminUser(target);
    }

    private static AdminUserDto MapToAdminUser(User user) =>
        new(
            user.Id,
            user.FirstName,
            user.LastName,
            $"{user.FirstName} {user.LastName}".Trim(),
            user.Email,
            user.PhoneNumber,
            user.Role?.Name,
            user.Department is null || user.Department.IsDeleted ? null : user.Department.Name,
            user.Affiliation is null || user.Affiliation.IsDeleted ? null : user.Affiliation.Name,
            user.AccountStatus.ToString(),
            user.LastLoginAt
        );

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
