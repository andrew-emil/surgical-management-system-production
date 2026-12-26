using System.Diagnostics;

using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

using SurgeryManagementSystem.Shared.Exceptions;

namespace SurgeryManagementSystem.Api.Middlewares;

public class GlobalExceptionHandler(
    ILogger<GlobalExceptionHandler> logger,
    IHostEnvironment environment
) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context,
        Exception ex,
        CancellationToken ct
    )
    {
        var (status, title) = ex switch
        {
            NotFoundException => (StatusCodes.Status404NotFound, "Not found"),
            BadRequestException => (StatusCodes.Status400BadRequest, "Bad request"),
            UnauthorizedException => (StatusCodes.Status401Unauthorized, "Unauthorized"),
            ConflictException => (StatusCodes.Status409Conflict, "Conflict"),
            ForbiddenException => (StatusCodes.Status403Forbidden, "Forbidden"),
            _ => (StatusCodes.Status500InternalServerError, "Server error"),
        };

        if (status == StatusCodes.Status500InternalServerError)
            logger.LogError(ex, "Unhandled exception");
        else
            logger.LogInformation("Handled {ExceptionType} as HTTP {Status}", ex.GetType().Name, status);

        // A response that already started cannot be replaced with a problem document.
        if (context.Response.HasStarted)
            return false;

        var problem = new ProblemDetails
        {
            Status = status,
            Title = title,
            // Never leak internal messages on 500. Stack traces only outside production.
            Detail =
                status == StatusCodes.Status500InternalServerError
                    ? environment.IsDevelopment()
                        ? ex.ToString()
                        : null
                    : ex.Message,
        };
        problem.Extensions["traceId"] = Activity.Current?.Id ?? context.TraceIdentifier;

        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(problem, ct);

        return true;
    }
}
