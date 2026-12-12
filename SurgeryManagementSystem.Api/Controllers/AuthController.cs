using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Service.Services.AuthServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.Auth;
using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(AuthService authService) : ControllerBase
{
    private const string RefreshCookie = "refreshToken";
    private const string CookiePath = "/api/auth";

    private IPAddress ClientIp => HttpContext.Connection.RemoteIpAddress ?? IPAddress.None;

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] string email, [FromBody] string password)
    {
        User user = await authService.LoginAsync(email, password);
        return Ok(user);
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] UserRegistrationDto userDto)
    {
        string userId = await authService.RegisterAsync(userDto);
        return Created(userId, userDto);
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] UserResetPasswordDto dto)
    {
        string userId = await authService.ResetPasswordAsync(dto);
        return Ok(userId);
    }

    [HttpPatch("forget-password")]
    public async Task<IActionResult> ForgetPassword(
        [FromBody] string email,
        [FromHeader] IPAddress iPAddress
    )
    {
        await authService.ForgetPasswordAsync(email, iPAddress);
        return Ok();
    }

    [HttpPost("verify")]
    public async Task<IActionResult> VerifyOtpCode([FromBody] string email, [FromBody] string code)
    {
        VerifyEmailResponseDto responseDto = await authService.VerifyOtpAsync(email, code);
        return Ok(responseDto);
    }

    [HttpPost("refresh"), AllowAnonymous]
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

    private void SetRefreshCookie(string token, DateTimeOffset expires) =>
        Response.Cookies.Append(RefreshCookie, token, BuildOptions(expires));

    private void DeleteRefreshCookie() =>
        Response.Cookies.Delete(RefreshCookie, BuildOptions(null));

    private static CookieOptions BuildOptions(DateTimeOffset? expires) =>
        new()
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.None, // Strict if front end and API share a site
            Path = CookiePath, // must match between Append and Delete
            Expires = expires,
        };
}
