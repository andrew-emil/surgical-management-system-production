using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Repository;

namespace SurgeryManagementSystem.Api.Security;

public static class JwtEventHandlers
{
    public static Task OnMessageReceived(MessageReceivedContext context)
    {
        if (
            context.Request.Path.StartsWithSegments("/api/notifications/stream")
            && context.Request.Query.TryGetValue("access_token", out var accessToken)
            && !string.IsNullOrWhiteSpace(accessToken)
        )
        {
            context.Token = accessToken;
        }

        return Task.CompletedTask;
    }

    /// <summary>
    /// Rejects otherwise-valid tokens when the user was deleted/deactivated or the token
    /// version changed (password reset, permission change, role deletion).
    /// </summary>
    public static async Task OnTokenValidated(TokenValidatedContext context)
    {
        string? sub = context.Principal?.FindFirst("sub")?.Value;
        string? tokenVersionClaim = context.Principal?.FindFirst("token_version")?.Value;

        if (
            !Guid.TryParse(sub, out Guid userId)
            || !int.TryParse(tokenVersionClaim, out int tokenVersion)
        )
        {
            context.Fail("Malformed token");
            return;
        }

        var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
        var state = await db
            .Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new { u.TokenVersion, u.IsDeleted, u.AccountStatus })
            .FirstOrDefaultAsync(context.HttpContext.RequestAborted);

        if (
            state is null
            || state.IsDeleted
            || state.AccountStatus != AccountStatus.Active
            || state.TokenVersion != tokenVersion
        )
        {
            context.Fail("Session is no longer valid");
        }
    }

    public static Task OnChallenge(JwtBearerChallengeContext context)
    {
        context.HandleResponse();
        return WriteProblem(
            context.HttpContext,
            StatusCodes.Status401Unauthorized,
            "Unauthorized",
            "Authentication is required or the access token is invalid or expired."
        );
    }

    public static Task OnForbidden(ForbiddenContext context) =>
        WriteProblem(
            context.HttpContext,
            StatusCodes.Status403Forbidden,
            "Forbidden",
            "You do not have permission to perform this action."
        );

    private static Task WriteProblem(HttpContext http, int status, string title, string detail)
    {
        http.Response.StatusCode = status;
        return http.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = detail,
            }
        );
    }
}
