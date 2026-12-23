using System.Net;
using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Audit;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.Events;
using SurgeryManagementSystem.Core.IRepositories;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Auth;
using SurgeryManagementSystem.Shared.Exceptions;
using SurgeryManagementSystem.Shared.Helpers;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service.Services.AuthServices;

public class AuthService(
    IUnitOfWork unitOfWork,
    IPasswordService passwordService,
    ITokenService tokenService,
    IPermissionProvider permissionProvider,
    IEventPublisher eventPublisher,
    AccountLockoutSettings accountLockout,
    IDevOtpSink devOtpSink,
    IAuditWriter auditWriter
) : IAuthService
{
    private const string InvalidCredentials = "Invalid credentials";
    private const int OtpExpirationMinutes = 15;
    private const int PasswordResetExpirationMinutes = 15;
    private readonly IRepository<User> _userRepo = unitOfWork.Repository<User>();

    // A real BCrypt hash of a throwaway value. Failed logins for unknown emails verify against
    // this so they cost the same time as a wrong password for a real account.
    private static readonly string DummyPasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(
        "invalid-login-placeholder",
        12
    );

    public async Task ForgetPasswordAsync(string email, IPAddress ipAddress)
    {
        string normalizedEmail = NormalizeEmail(email);
        var user = await _userRepo.FindFirstAsync(u => u.Email.ToLower() == normalizedEmail);
        if (user is null)
            return;
        if (user.IsDeleted || user.AccountStatus != AccountStatus.Active)
            return;

        string token = CryptoHelper.GenerateToken();
        string hashedToken = CryptoHelper.Sha256(token);

        var securityToken = new UserSecurityToken
        {
            UserId = user.Id,
            Purpose = SecurityTokenPurpose.PasswordReset,
            TokenHash = hashedToken,
            ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(PasswordResetExpirationMinutes),
            CreatedByIp = ipAddress,
            CreatedAt = DateTimeOffset.UtcNow,
        };

        await unitOfWork.Repository<UserSecurityToken>().AddAsync(securityToken);
        await unitOfWork.CompleteAsync();

        await eventPublisher.PublishAsync(
            new PasswordResetRequestedEvent(
                user.Id,
                user.Email,
                user.FirstName,
                token,
                PasswordResetExpirationMinutes
            )
        );

        return;
    }

    public async Task<User> LoginAsync(string email, string password)
    {
        string normalizedEmail = NormalizeEmail(email);
        var utcNow = DateTimeOffset.UtcNow;

        // Case and surrounding whitespace must not change which account is being tried, or the
        // per-account counter below could be sidestepped by typing the address differently.
        User? user = await _userRepo.FindFirstAsync(u => u.Email.ToLower() == normalizedEmail);

        // Unknown, deleted and inactive accounts all answer exactly like a wrong password, so
        // the endpoint cannot be used to find out which emails are registered.
        if (user is null || user.IsDeleted || user.AccountStatus != AccountStatus.Active)
        {
            passwordService.Verify(password, DummyPasswordHash);
            // Committed before the throw: there is no later commit for a refused request to join.
            await auditWriter.WriteNowAsync(
                new AuditEntry(
                    AuditAction.LoginFailed,
                    nameof(User),
                    user?.Id.ToString(),
                    NewValues: new { Email = normalizedEmail, Reason = "Unknown, deleted or inactive account" },
                    ActorUserId: user?.Id,
                    ActorEmail: normalizedEmail
                )
            );
            throw new UnauthorizedException(InvalidCredentials);
        }

        if (user.LockoutEndAt is not null && user.LockoutEndAt > utcNow)
        {
            // Deliberately the same answer, and the same cost, as a wrong password: telling the
            // caller the account is locked would confirm that the account exists. The lockout
            // itself is what protects the account, not the response.
            passwordService.Verify(password, DummyPasswordHash);
            await auditWriter.WriteNowAsync(
                new AuditEntry(
                    AuditAction.LoginFailed,
                    nameof(User),
                    user.Id.ToString(),
                    NewValues: new { Email = user.Email, Reason = "Account locked out" },
                    ActorUserId: user.Id,
                    ActorEmail: user.Email
                )
            );
            throw new UnauthorizedException(InvalidCredentials);
        }

        if (!passwordService.Verify(password, user.PasswordHash))
        {
            RegisterFailedAttempt(user, utcNow);
            _userRepo.Update(user);
            await auditWriter.WriteNowAsync(
                new AuditEntry(
                    AuditAction.LoginFailed,
                    nameof(User),
                    user.Id.ToString(),
                    NewValues: new { Email = user.Email, Reason = "Wrong password" },
                    ActorUserId: user.Id,
                    ActorEmail: user.Email
                )
            );
            await unitOfWork.CompleteAsync();
            throw new UnauthorizedException(InvalidCredentials);
        }

        // A correct password clears the counter, so a user is never locked out by their own typos.
        user.FailedLoginAttempts = 0;
        user.LockoutEndAt = null;
        _userRepo.Update(user);
        string otp = await GenerateOtpForUser(user);

        await auditWriter.WriteNowAsync(
            new AuditEntry(
                AuditAction.Login,
                nameof(User),
                user.Id.ToString(),
                NewValues: new { user.Email },
                ActorUserId: user.Id,
                ActorEmail: user.Email
            )
        );

        await eventPublisher.PublishAsync(
            new UserLoggedInEvent(user.Id, user.Email, user.FirstName, otp, OtpExpirationMinutes)
        );

        return user;
    }

    public async Task LogoutAsync(string refreshToken, IPAddress ipAddress)
    {
        var hash = CryptoHelper.Sha256(refreshToken);
        var tokens = unitOfWork.Repository<RefreshToken>();

        var token = await tokens.FindFirstAsync(t => t.TokenHash == hash);
        if (token is null)
            return; // idempotent: unknown token, nothing to do

        var family = await tokens.FindAsync(t =>
            t.TokenFamilyId == token.TokenFamilyId && t.RevokedAt == null
        );

        foreach (var t in family)
        {
            t.RevokedAt = DateTimeOffset.UtcNow;
            t.RevokedByIp = ipAddress;
            t.RevocationReason = RefreshTokenRevocationReason.UserLogout;
        }

        await unitOfWork.CompleteAsync();
    }

    public async Task<AuthResult> RefreshTokenAsync(string refreshToken, IPAddress ipAddress)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            throw new UnauthorizedException("Invalid refresh token");

        var refreshTokenRepo = unitOfWork.Repository<RefreshToken>();
        string tokenHash = CryptoHelper.Sha256(refreshToken);

        var existingToken = await refreshTokenRepo.FindFirstAsync(t => t.TokenHash == tokenHash)
            ?? throw new UnauthorizedException("Invalid refresh token");
        var utcNow = DateTimeOffset.UtcNow;

        if (existingToken.IsRevoked)
        {
            var activeFamilyTokens = (
                await refreshTokenRepo.FindAsync(t =>
                    t.TokenFamilyId == existingToken.TokenFamilyId && t.RevokedAt == null
                )
            ).ToList();

            if (activeFamilyTokens.Count > 0)
            {
                foreach (var familyToken in activeFamilyTokens)
                {
                    familyToken.RevokedAt = utcNow;
                    familyToken.RevokedByIp = ipAddress;
                    familyToken.RevocationReason = RefreshTokenRevocationReason.ReuseDetected;
                }

                await unitOfWork.CompleteAsync();
            }

            throw new UnauthorizedException("Invalid refresh token");
        }

        if (existingToken.ExpiresAt <= utcNow)
        {
            existingToken.RevokedAt = utcNow;
            existingToken.RevokedByIp = ipAddress;
            existingToken.RevocationReason = RefreshTokenRevocationReason.Expired;
            await unitOfWork.CompleteAsync();

            throw new UnauthorizedException("Refresh token has expired");
        }

        var user = await _userRepo.GetByIdAsync(existingToken.UserId)
            ?? throw new NotFoundException("User not found");
        if (
            user.IsDeleted
            || user.AccountStatus
                is AccountStatus.Inactive
                    or AccountStatus.Suspended
                    or AccountStatus.Rejected
        )
        {
            existingToken.RevokedAt = utcNow;
            existingToken.RevokedByIp = ipAddress;
            existingToken.RevocationReason = RefreshTokenRevocationReason.AccountDeactivated;
            await unitOfWork.CompleteAsync();

            throw new UnauthorizedException("Account is not active");
        }

        if (user.LockoutEndAt is not null && user.LockoutEndAt > utcNow)
            throw new UnauthorizedException("Account is locked, try again later");

        if (user.RoleId is int roleId && user.Role is null)
            user.Role = await unitOfWork.Repository<Role>().FindFirstAsync(r => r.Id == roleId);

        var permissions = await permissionProvider.GetPermissionCodesAsync(user.RoleId);
        var accessToken = tokenService.GenerateAccessToken(user, permissions);
        var rotatedRefresh = tokenService.GenerateRefreshToken();

        var newRefreshToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = rotatedRefresh.TokenHash,
            TokenFamilyId = existingToken.TokenFamilyId,
            JwtId = accessToken.JwtId,
            CreatedAt = utcNow,
            ExpiresAt = rotatedRefresh.ExpiresAt,
            CreatedByIp = ipAddress,
            UserAgent = existingToken.UserAgent,
            DeviceName = existingToken.DeviceName,
        };

        existingToken.RevokedAt = utcNow;
        existingToken.RevokedByIp = ipAddress;
        existingToken.RevocationReason = RefreshTokenRevocationReason.Rotated;
        existingToken.ReplacedByTokenId = newRefreshToken.Id;
        existingToken.ReplacedByToken = newRefreshToken;

        await refreshTokenRepo.AddAsync(newRefreshToken);
        await unitOfWork.CompleteAsync();

        return new AuthResult(accessToken.Token, rotatedRefresh.Token, rotatedRefresh.ExpiresAt);
    }

    public async Task<string> RegisterAsync(UserRegistrationDto userRegistrationDto)
    {
        string normalizedEmail = NormalizeEmail(userRegistrationDto.Email);
        var extUser = await _userRepo.FindFirstAsync(u =>
            !u.IsDeleted
            && (
                u.Email.ToLower() == normalizedEmail
                || u.PhoneNumber == userRegistrationDto.PhoneNumber
            )
        );
        if (extUser is not null)
            throw new ConflictException("User with this email or Phone Number already exist!");

        var affiliation = await unitOfWork
            .Repository<Affiliation>()
            .FindFirstAsync(a => a.Id == userRegistrationDto.AffiliationId && !a.IsDeleted)
            ?? throw new NotFoundException("Affiliation not found");

        var department = await unitOfWork
            .Repository<Department>()
            .FindFirstAsync(d => d.Id == userRegistrationDto.DepartmentId && !d.IsDeleted)
            ?? throw new NotFoundException("Department not found");

        if (department.AffiliationId != affiliation.Id)
            throw new BadRequestException("Selected department does not belong to the selected affiliation");

        var role = await unitOfWork
            .Repository<Role>()
            .FindFirstAsync(r => r.Id == userRegistrationDto.RoleId)
            ?? throw new NotFoundException("Role not found");

        if (role.Name.Equals("Admin", StringComparison.OrdinalIgnoreCase))
            throw new BadRequestException("Cannot self-register with the Admin role");

        var hashedPassword = passwordService.Hash(userRegistrationDto.Password);
        var newUser = new User
        {
            Id = Guid.NewGuid(),
            FirstName = userRegistrationDto.FirstName,
            LastName = userRegistrationDto.LastName,
            Email = normalizedEmail,
            PhoneNumber = userRegistrationDto.PhoneNumber,
            PasswordHash = hashedPassword,
            AccountStatus = AccountStatus.Pending,
            RoleId = role.Id,
            DepartmentId = department.Id,
            AffiliationId = affiliation.Id,
        };

        await _userRepo.AddAsync(newUser);
        await auditWriter.WriteAsync(
            new AuditEntry(
                AuditAction.Signup,
                nameof(User),
                newUser.Id.ToString(),
                NewValues: new { newUser.Email, Role = role.Name, Department = department.Name },
                ActorUserId: newUser.Id,
                ActorEmail: newUser.Email,
                ActorRole: role.Name
            )
        );
        await GenerateOtpForUser(newUser);

        await eventPublisher.PublishAsync(
            new RoleNotificationRequestedEvent(
                RoleName: "Admin",
                Type: NotificationType.AccountRegistration,
                Title: "New Account Registration Pending Approval",
                Message: $"{newUser.FirstName} {newUser.LastName} ({newUser.Email}) registered as {role.Name} in {department.Name} ({affiliation.Name}) and is awaiting approval.",
                ReferenceEntityType: "User",
                ReferenceEntityId: newUser.Id
            )
        );

        return newUser.Id.ToString();
    }

    public async Task<string> ResetPasswordAsync(UserResetPasswordDto userResetPasswordDto)
    {
        User extUser;
        UserSecurityToken userSecurityToken;
        try
        {
            extUser = await ValidateUserAccountByEmail(userResetPasswordDto.Email);
            userSecurityToken = await GetLatestActiveSecurityTokenAsync(
                extUser.Id,
                SecurityTokenPurpose.PasswordReset
            );
        }
        catch (Exception ex) when (ex is NotFoundException or UnauthorizedException)
        {
            // Unknown email, inactive account and expired token answer the same way.
            throw new UnauthorizedException("Invalid or expired reset token");
        }

        if (
            !CryptoHelper.FixedTimeEquals(
                userSecurityToken.TokenHash,
                CryptoHelper.Sha256(userResetPasswordDto.Token)
            )
        )
            throw new UnauthorizedException("Invalid or expired reset token");

        var utcNow = DateTimeOffset.UtcNow;
        var hashedPassword = passwordService.Hash(userResetPasswordDto.NewPassword);
        extUser.PasswordHash = hashedPassword;
        extUser.UpdatedAt = utcNow;
        extUser.TokenVersion++; // invalidates every issued access token
        // A password reset is proof of mailbox ownership, so it also clears a lockout: otherwise a
        // user locked out by an attacker (or by their own typos) has no way back in for an hour.
        extUser.LockoutEndAt = null;
        extUser.FailedLoginAttempts = 0;
        userSecurityToken.ConsumedAt = utcNow;

        var activeRefreshTokens = await unitOfWork
            .Repository<RefreshToken>()
            .FindAsync(t => t.UserId == extUser.Id && t.RevokedAt == null);
        foreach (var refreshToken in activeRefreshTokens)
        {
            refreshToken.RevokedAt = utcNow;
            refreshToken.RevocationReason = RefreshTokenRevocationReason.PasswordChanged;
        }

        await unitOfWork.CompleteAsync();

        return extUser.Id.ToString();
    }

    public async Task<VerifyEmailResponseDto> VerifyOtpAsync(
        string otp,
        string email,
        IPAddress ipAddress,
        string? userAgent
    )
    {
        User user;
        UserSecurityToken userSecurityToken;
        try
        {
            user = await ValidateUserAccountByEmail(email);

            // Guessing a 6-digit code is the same attack as guessing a password, so the account
            // lockout applies here too. Same generic answer either way.
            if (user.LockoutEndAt is not null && user.LockoutEndAt > DateTimeOffset.UtcNow)
                throw new UnauthorizedException("Invalid or expired verification code");

            userSecurityToken = await GetLatestActiveSecurityTokenAsync(
                user.Id,
                SecurityTokenPurpose.TwoFactorOtp
            );
        }
        catch (Exception ex) when (ex is NotFoundException or UnauthorizedException)
        {
            // Unknown email, inactive account and expired code answer the same way.
            throw new UnauthorizedException("Invalid or expired verification code");
        }

        var utcNow = DateTimeOffset.UtcNow;

        if (!CryptoHelper.FixedTimeEquals(userSecurityToken.TokenHash, CryptoHelper.Sha256(otp)))
        {
            userSecurityToken.AttemptCount++;
            RegisterFailedAttempt(user, utcNow); // counts toward the account lockout too
            await unitOfWork.CompleteAsync();
            throw new UnauthorizedException("Invalid or expired verification code");
        }

        userSecurityToken.ConsumedAt = utcNow;
        user.LockoutEndAt = null;
        user.FailedLoginAttempts = 0;
        user.LastLoginAt = utcNow;

        if (user.RoleId is int roleId && user.Role is null)
            user.Role = await unitOfWork.Repository<Role>().FindFirstAsync(r => r.Id == roleId);

        var permissions = await permissionProvider.GetPermissionCodesAsync(user.RoleId);
        var accessToken = tokenService.GenerateAccessToken(user, permissions);
        var refreshToken = tokenService.GenerateRefreshToken();

        await unitOfWork
            .Repository<RefreshToken>()
            .AddAsync(
                new RefreshToken
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    TokenHash = refreshToken.TokenHash,
                    TokenFamilyId = Guid.NewGuid(),
                    JwtId = accessToken.JwtId,
                    CreatedAt = utcNow,
                    ExpiresAt = refreshToken.ExpiresAt,
                    CreatedByIp = ipAddress,
                    UserAgent = userAgent is { Length: > 512 } ? userAgent[..512] : userAgent,
                }
            );

        await unitOfWork.CompleteAsync();

        AuthResult authResult = new(accessToken.Token, refreshToken.Token, refreshToken.ExpiresAt);

        VerifyEmailResponseDto responseDto = new(
            user.Id,
            user.FirstName,
            user.LastName,
            user.Email,
            user.AvatarUrl,
            user.Role?.Name ?? "N/A",
            authResult
        );
        return responseDto;
    }

    private async Task<UserSecurityToken> GetLatestActiveSecurityTokenAsync(
        Guid userId,
        SecurityTokenPurpose purpose
    )
    {
        var token = await unitOfWork
            .Repository<UserSecurityToken>()
            .Query()
            .Where(t => t.UserId == userId && t.Purpose == purpose && t.ConsumedAt == null)
            .OrderByDescending(t => t.CreatedAt)
            .FirstOrDefaultAsync()
            ?? throw new NotFoundException("Security token not found");

        if (token.ExpiresAt <= DateTimeOffset.UtcNow)
            throw new UnauthorizedException("Security token has expired");
        if (token.AttemptCount >= token.MaxAttempts)
            throw new UnauthorizedException("Too many attempts, request a new code");

        return token;
    }

    private async Task<User> ValidateUserAccountByEmail(string email)
    {
        string normalizedEmail = NormalizeEmail(email);
        User user = await _userRepo.FindFirstAsync(u => u.Email.ToLower() == normalizedEmail)
            ?? throw new NotFoundException("User not found");
        return user.IsDeleted || user.AccountStatus != AccountStatus.Active
                ? throw new UnauthorizedException("User is not active")
            : user.LockoutEndAt is not null && user.LockoutEndAt > DateTimeOffset.UtcNow
                ? throw new UnauthorizedException("Account is locked, try again later")
            : user;
    }

    /// <summary>
    /// Emails are compared and stored trimmed and lower-cased, so one account cannot be reached
    /// under several spellings and its failure counter cannot be reset by changing the case.
    /// </summary>
    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    /// <summary>
    /// Counts a wrong password against the account. Reaching the threshold locks the account for
    /// a fixed window; the counter is stored on the user row, so every API instance shares it.
    /// </summary>
    private void RegisterFailedAttempt(User user, DateTimeOffset utcNow)
    {
        user.FailedLoginAttempts++;

        if (user.FailedLoginAttempts < accountLockout.MaxFailedAttempts)
            return;

        user.FailedLoginAttempts = 0;
        user.LockoutEndAt = utcNow.AddMinutes(accountLockout.LockoutMinutes);
    }

    public async Task<MeResponseDto> GetMeAsync(Guid userId, CancellationToken ct = default)
    {
        // The fields this response carries and nothing else: the user row is not needed, and it
        // carries the password hash. The sign-in path still reads the whole user, as it must.
        var user = await unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new
            {
                u.Id,
                u.FirstName,
                u.LastName,
                u.Email,
                u.AvatarUrl,
                u.AccountStatus,
                u.IsDeleted,
                u.RoleId,
                RoleName = u.Role == null ? null : u.Role.Name,
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("User not found");

        if (user.IsDeleted || user.AccountStatus != AccountStatus.Active)
            throw new UnauthorizedException("User is not active");

        var permissions = await permissionProvider.GetPermissionCodesAsync(user.RoleId, ct);

        return new MeResponseDto(
            user.Id,
            user.FirstName,
            user.LastName,
            $"{user.FirstName} {user.LastName}".Trim(),
            user.Email,
            user.AvatarUrl,
            user.AccountStatus.ToString(),
            user.RoleId,
            user.RoleName,
            permissions
        );
    }

    private async Task<string> GenerateOtpForUser(User user)
    {
        string otp = CryptoHelper.GenerateOtp();
        string hashedToken = CryptoHelper.Sha256(otp);

        // Development only, and a no-op everywhere else: the code itself is never stored, so
        // without this nobody can read the code that was just emailed. See IDevOtpSink.
        devOtpSink.Record(user.Email, otp);

        UserSecurityToken userSecurityToken = new()
        {
            UserId = user.Id,
            Purpose = SecurityTokenPurpose.TwoFactorOtp,
            TokenHash = hashedToken,
            ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(OtpExpirationMinutes),
            CreatedAt = DateTimeOffset.UtcNow,
        };

        await unitOfWork.Repository<UserSecurityToken>().AddAsync(userSecurityToken);
        await unitOfWork.CompleteAsync();

        return otp;
    }

}
