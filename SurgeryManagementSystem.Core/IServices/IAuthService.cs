using System.Net;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Auth;

namespace SurgeryManagementSystem.Core.IServices;

public interface IAuthService
{
    Task<User> LoginAsync(string email, string password);
    Task<string> RegisterAsync(UserRegistrationDto userRegistrationDto);
    Task ForgetPasswordAsync(string email, IPAddress ipAddress);
    Task<string> ResetPasswordAsync(UserResetPasswordDto userResetPasswordDto);
    Task<VerifyEmailResponseDto> VerifyOtpAsync(
        string otp,
        string email,
        IPAddress ipAddress,
        string? userAgent
    );
    Task<AuthResult> RefreshTokenAsync(string refreshToken, IPAddress ipAddress);
    Task LogoutAsync(string refreshToken, IPAddress ipAddress);
}
