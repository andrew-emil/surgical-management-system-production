using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using SurgeryManagementSystem.Api.Security;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Auth;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(IAuthService authService, AuthCookieSettings cookieSettings)
    : ControllerBase
{
    private const string RefreshCookie = "refreshToken";
    private const string CookiePath = "/api/auth";

    /// <summary>
    /// A marker that says "this browser has a session", not a credential: no token, no value
    /// beyond "1". The refresh token itself stays HttpOnly and unreadable to JavaScript, so the
    /// browser cannot tell whether a session exists; without this marker the app asks for a
    /// refresh on every cold load, including the ones where nobody has ever signed in, and each
    /// of those is a 401 in the console. Path is "/" because document.cookie only exposes cookies
    /// whose path matches the page, and the app lives at "/" while the refresh cookie lives at
    /// /api/auth.
    /// </summary>
    private const string SessionMarkerCookie = "sms_session";

    private IPAddress ClientIp => HttpContext.Connection.RemoteIpAddress ?? IPAddress.None;

    /// <summary>
    /// Who the caller is, from the access token. This is the only auth endpoint that needs a
    /// token, and the only one that is not under the per-IP auth budget: it is a normal
    /// authenticated read, covered by the global per-user limiter.
    /// </summary>
    [HttpGet("me"), Authorize]
    public async Task<ActionResult<MeResponseDto>> Me(CancellationToken ct) =>
        Ok(await authService.GetMeAsync(GetCurrentUserId(), ct));

    private Guid GetCurrentUserId()
    {
        string? rawId =
            User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);

        return Guid.TryParse(rawId, out Guid userId)
            ? userId
            : throw new UnauthorizedException("Unauthorized");
    }

    [HttpPost("login"), AllowAnonymous]
    [EnableRateLimiting(Program.AuthRateLimitPolicy)]
    public async Task<IActionResult> Login([FromBody] LoginRequestDto dto)
    {
        await authService.LoginAsync(dto.Email, dto.Password);
        return Ok(new { message = "Verification code sent" });
    }

    [HttpPost("register"), AllowAnonymous]
    [EnableRateLimiting(Program.AuthRateLimitPolicy)]
    public async Task<IActionResult> Register([FromBody] UserRegistrationDto userDto)
    {
        string userId = await authService.RegisterAsync(userDto);
        // Only the new id goes back: the request body carries the plaintext password.
        return Created(userId, new { id = userId });
    }

    [HttpPost("reset-password"), AllowAnonymous]
    [EnableRateLimiting(Program.AuthRateLimitPolicy)]
    public async Task<IActionResult> ResetPassword([FromBody] UserResetPasswordDto dto)
    {
        string userId = await authService.ResetPasswordAsync(dto);
        return Ok(userId);
    }

    [HttpPatch("forget-password"), AllowAnonymous]
    [EnableRateLimiting(Program.AuthRateLimitPolicy)]
    public async Task<IActionResult> ForgetPassword([FromBody] ForgetPasswordRequestDto dto)
    {
        await authService.ForgetPasswordAsync(dto.Email, ClientIp);
        return Ok();
    }

    [HttpPost("verify"), AllowAnonymous]
    [EnableRateLimiting(Program.AuthRateLimitPolicy)]
    public async Task<IActionResult> VerifyOtpCode([FromBody] VerifyOtpRequestDto dto)
    {
        VerifyEmailResponseDto response = await authService.VerifyOtpAsync(
            dto.Code,
            dto.Email,
            ClientIp,
            Request.Headers.UserAgent.ToString()
        );

        // The refresh token only travels in the HttpOnly cookie, never in the body.
        SetRefreshCookie(
            response.AuthResult.RefreshToken,
            response.AuthResult.RefreshTokenExpiresAt
        );
        return Ok(
            response with
            {
                AuthResult = new AuthResult(
                    response.AuthResult.Token,
                    string.Empty,
                    response.AuthResult.RefreshTokenExpiresAt
                ),
            }
        );
    }

    [HttpPost("refresh"), AllowAnonymous]
    [EnableRateLimiting(Program.AuthRateLimitPolicy)]
    public async Task<ActionResult<string>> Refresh()
    {
        if (
            !Request.Cookies.TryGetValue(RefreshCookie, out var token)
            || string.IsNullOrWhiteSpace(token)
        )
        {
            return Unauthorized(new { message = "Invalid refresh token" });
        }

        try
        {
            var result = await authService.RefreshTokenAsync(token, ClientIp);
            SetRefreshCookie(result.RefreshToken, result.RefreshTokenExpiresAt); // always overwrite: old token is revoked
            return Ok(result.Token);
        }
        catch (UnauthorizedException ex)
        {
            DeleteRefreshCookie();
            return Unauthorized(new { message = ex.Message });
        }
    }

    [HttpPost("logout"), AllowAnonymous]
    [EnableRateLimiting(Program.AuthRateLimitPolicy)]
    public async Task<IActionResult> Logout()
    {
        if (
            Request.Cookies.TryGetValue(RefreshCookie, out var token)
            && !string.IsNullOrWhiteSpace(token)
        )
        {
            await authService.LogoutAsync(token, ClientIp);
        }

        DeleteRefreshCookie();
        return NoContent();
    }

    private void SetRefreshCookie(string token, DateTimeOffset expires)
    {
        Response.Cookies.Append(RefreshCookie, token, BuildOptions(expires));
        Response.Cookies.Append(SessionMarkerCookie, "1", BuildMarkerOptions(expires));
    }

    private void DeleteRefreshCookie()
    {
        Response.Cookies.Delete(RefreshCookie, BuildOptions(null));
        Response.Cookies.Delete(SessionMarkerCookie, BuildMarkerOptions(null));
    }

    private CookieOptions BuildMarkerOptions(DateTimeOffset? expires) =>
        new()
        {
            HttpOnly = false, // has to be readable by the app to decide whether to refresh
            Secure = cookieSettings.Secure,
            SameSite = cookieSettings.SameSiteMode,
            Domain = cookieSettings.Domain,
            Path = "/",
            Expires = expires,
        };

    private CookieOptions BuildOptions(DateTimeOffset? expires) =>
        new()
        {
            HttpOnly = true,
            Secure = cookieSettings.Secure,
            SameSite = cookieSettings.SameSiteMode,
            Domain = cookieSettings.Domain,
            Path = CookiePath, // must match between Append and Delete
            Expires = expires,
        };
}
